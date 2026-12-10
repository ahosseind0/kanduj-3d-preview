import * as THREE from './vendor/three/three.module.js';
import { GLTFLoader } from './vendor/three/loaders/GLTFLoader.js';
import { OrbitControls } from './vendor/three/controls/OrbitControls.js';
import { RoomEnvironment } from './vendor/three/environments/RoomEnvironment.js';

// ============================================================================
// 1. PERSIAN STORY CHAPTERS, LIVE PRODUCTS & STORY WALL DATA
// ============================================================================
const CHAPTERS = [
  {
    t0: 0.00, t1: 0.14,
    kicker: 'پردهٔ ۱ از ۷ · بامدادِ شالیزار شمال',
    title: 'کاشتِ نشاء در آبِ آینه‌ای',
    desc: 'در سپیده‌دمِ گیلان و مازندران، نشاءهای جوان ردیف‌به‌ردیف درون شالیزار غرقاب کاشته می‌شوند.',
  },
  {
    t0: 0.14, t1: 0.30,
    kicker: 'پردهٔ ۲ از ۷ · بلوغ در آفتاب شمال',
    title: 'رشدِ ساقه‌ها و طلایی شدنِ خوشه‌ها',
    desc: 'ساقه‌ها زیر نسیم و آفتاب قد می‌کشند، آبِ زمین جمع می‌شود و دشتِ سبز به طلای رسیده بدل می‌گردد.',
  },
  {
    t0: 0.30, t1: 0.45,
    kicker: 'پردهٔ ۳ از ۷ · فصل برداشت',
    title: 'درو به رسمِ اصیل و بستنِ بافه‌ها',
    desc: 'خوشه‌های سنگینِ کشتِ اول درو شده و در کنار کلبهٔ چوبی کندوج به شکل بافه‌های طلایی چیده می‌شوند.',
  },
  {
    t0: 0.45, t1: 0.60,
    kicker: 'پردهٔ ۴ از ۷ · سرِ زمین و پیش از بارگیری',
    title: 'کارشناسی و خرید مستقیم توسط کندوج',
    desc: 'پیش از آن‌که بار روی وانت برود، تیم کندوج دانه را روی ترازو و سینی نمونه بررسی کرده و با مهر مستقیم تأیید می‌کند.',
  },
  {
    t0: 0.60, t1: 0.77,
    kicker: 'پردهٔ ۵ از ۷ · از مزرعه تا شهر',
    title: 'بارگیری روی وانت محلی شمال و حرکت',
    desc: 'کیسه‌های کنفیِ پلمپ‌شده داخل باربند چوبی وانت چیده می‌شوند و بی‌واسطه راهی حجرهٔ کندوج می‌گردند.',
  },
  {
    t0: 0.77, t1: 0.89,
    kicker: 'پردهٔ ۶ از ۷ · رسیدن به بازارچه',
    title: 'سردرِ گرم و ویترینِ کیسه‌های بازِ کندوج',
    desc: 'وانت جلوی حجرهٔ آجرقزاقی کندوج می‌ایستد؛ پشت ویترین شیشه‌ای، کیسه‌های کنفیِ تازه برای انتخاب آماده‌اند.',
  },
  {
    t0: 0.89, t1: 1.01,
    kicker: 'پردهٔ ۷ از ۷ · داخل حجرهٔ سنتی کندوج',
    title: 'خوش آمدید — کیسهٔ برنج مورد نظرتان را انتخاب کنید',
    desc: 'هر ۵ رقم برنجِ کشتِ اول روبه‌روی شماست؛ روی هر کیسه بزنید یا وارد خرید پیشرفته شوید.',
  },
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
  { id: 'p-rice-khoshpokht', short: 'خوش‌پخت', name: 'خوش‌پخت', swatch: '#cfb68f', region: 'گیلان · کشت اول', category: 'daily', price_rials: 12000000, unit_price: 1200000, per: 10, unit: 'کیلوگرم', pack: 'کیسه ۱۰ کیلوگرمی', in_stock: true, aroma: 'ملایم و خوشایند', elongation: '۱٫۹× ری', texture: 'مقاوم به شفته', note: 'انتخابی مطمئن و اقتصادی برای پخت روزانه؛ دانه‌ها همیشه دانه‌دانه و خوش‌فرم درمی‌آیند.' },
  { id: 'p-rice-hashemi-ekstra', short: 'هاشمی درجه‌یک', name: 'هاشمی درجه‌یک', swatch: '#5e4335', region: 'رشت · سورتینگ الک‌شده', category: 'premium', price_rials: 20000000, unit_price: 2000000, per: 10, unit: 'کیلوگرم', pack: 'کیسه ۱۰ کیلوگرمی', in_stock: true, aroma: 'اصیل و عمیق', elongation: '۲٫۲× ری', texture: 'مجلسی و سبک', note: 'هاشمی درجه‌یک سورتینگ‌لیزری و الک‌شده؛ کاملاً یکدست بدون نیم‌دانه.' },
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
const cinemaCanvas = document.getElementById('cinema-outdoor-canvas');
const cinemaCtx = cinemaCanvas ? cinemaCanvas.getContext('2d') : null;
const sackPinsLayer = document.getElementById('sack-pins-layer');

// Photorealistic 120-Frame Straight-Rail Blender Cycles Outdoor Sequence (0% -> 91%, smooth doorway handoff -> 3D Hojreh!)
const CYCLES_COUNT = 120;
const CYCLES_OUTDOOR_END = 0.91;
const CYCLES_FADE_START = 0.90;
const CYCLES_FADE_END = 0.955;
const cinemaFrames = new Array(CYCLES_COUNT).fill(null);
let cinemaLastIdx = -1;
let cinemaReadyFirst = false;

function resizeCinemaCanvas() {
  if (!cinemaCanvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cinemaCanvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
  cinemaCanvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
  cinemaLastIdx = -1;
}

function drawOutdoorCyclesFrame(p, force = false) {
  if (!cinemaCanvas || !cinemaCtx) return false;
  if (p >= CYCLES_FADE_END) {
    cinemaCanvas.style.opacity = '0';
    cinemaCanvas.style.visibility = 'hidden';
    return false;
  }
  const op = p <= CYCLES_FADE_START
    ? 1
    : Math.max(0, Math.min(1, 1 - (p - CYCLES_FADE_START) / (CYCLES_FADE_END - CYCLES_FADE_START)));
  cinemaCanvas.style.visibility = 'visible';
  cinemaCanvas.style.opacity = op.toFixed(3);

  const norm = clamp01(p / CYCLES_OUTDOOR_END);
  const idx = Math.min(CYCLES_COUNT - 1, Math.max(0, Math.round(norm * (CYCLES_COUNT - 1))));
  let bmp = cinemaFrames[idx];
  if (!bmp) {
    for (let off = 1; off < CYCLES_COUNT; off++) {
      if (idx - off >= 0 && cinemaFrames[idx - off]) { bmp = cinemaFrames[idx - off]; break; }
      if (idx + off < CYCLES_COUNT && cinemaFrames[idx + off]) { bmp = cinemaFrames[idx + off]; break; }
    }
  }
  if (!bmp) return false;
  if (force || idx !== cinemaLastIdx || !cinemaFrames[idx]) {
    cinemaLastIdx = idx;
    const cw = cinemaCanvas.width;
    const ch = cinemaCanvas.height;
    const scale = Math.max(cw / bmp.width, ch / bmp.height);
    const dw = bmp.width * scale;
    const dh = bmp.height * scale;
    cinemaCtx.drawImage(bmp, (cw - dw) * 0.5, (ch - dh) * 0.5, dw, dh);
  }
  return op >= 0.999;
}

function preloadOutdoorCyclesFrames() {
  if (!cinemaCanvas) return Promise.resolve();
  resizeCinemaCanvas();
  const loadOne = async (i) => {
    const num = String(i + 1).padStart(3, '0');
    try {
      const r = await fetch(`./cinema/journey_full/f_${num}.webp`);
      if (!r.ok) return null;
      const bmp = await createImageBitmap(await r.blob());
      cinemaFrames[i] = bmp;
      if (i === 0) {
        cinemaReadyFirst = true;
        drawOutdoorCyclesFrame(scrollSmooth, true);
      }
      return bmp;
    } catch { return null; }
  };
  // Load anchor keyframes first (Point Zero + evenly spaced markers + Open Shop Doors) for instant smooth scrubbing!
  const firstPromise = loadOne(0);
  const priority = [119, 15, 30, 45, 60, 75, 90, 105];
  const rest = [];
  for (let i = 2; i < CYCLES_COUNT; i += 2) if (!priority.includes(i)) rest.push(i);
  for (let i = 1; i < CYCLES_COUNT; i += 2) if (!priority.includes(i)) rest.push(i);
  const queue = [...priority, ...rest];
  let cursor = 0;
  const worker = async () => {
    while (cursor < queue.length) {
      await loadOne(queue[cursor++]);
    }
  };
  Promise.all(Array.from({ length: 6 }, worker)).then(() => {
    window.__KANDUJ_CYCLES_ALL_LOADED__ = true;
    drawOutdoorCyclesFrame(scrollSmooth, true);
  });
  return firstPromise;
}
const loaderEl = document.getElementById('loader');
const loaderFill = document.getElementById('loader-fill');
const loaderStatus = document.getElementById('loader-status');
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
const cartBadge = document.getElementById('cart-badge');
const hoverTip = document.getElementById('hover-tip');

const productDrawer = document.getElementById('product-drawer');
const drawerBackOverview = document.getElementById('drawer-back-overview');
const drawerPrev = document.getElementById('drawer-prev');
const drawerNext = document.getElementById('drawer-next');
const drawerClose = document.getElementById('drawer-close');
const drawerSwitcher = document.getElementById('drawer-switcher');
const drawerRegion = document.getElementById('drawer-region');
const drawerName = document.getElementById('drawer-name');
const drawerImg = document.getElementById('drawer-img');
const drawerDots = document.getElementById('drawer-dots');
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

// Live Babol, Mazandaran weather & true local solar state (refreshed from /api/v1/public/weather)
let liveWeather = {
  city_fa: 'بابل',
  live: false,
  is_day: true,
  phase: 'day',
  condition: 'cloudy',
  label_fa: 'ابری',
  temp_c: null,
  cloud_cover: 75,
  wind_kmh: 8,
  rain_intensity: 0,
};

// ============================================================================
// 3. THREE.JS RENDERER, CINEMA-CALIBRATED LIGHTING & PMREM ENVIRONMENT
// ============================================================================
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.94; // Cinema exposure: prevents washed-out white rice mounds & deepens brick relief!
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#c9d5c8');
scene.fog = new THREE.FogExp2('#d8cbb9', 0.0115);

const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex;
scene.environmentIntensity = 0.48;

const isMobileView = () => window.innerWidth <= 820;
const isTabletView = () => window.innerWidth > 820 && window.innerWidth <= 1024;
const getResponsiveFov = () => {
  const asp = window.innerWidth / Math.max(1, window.innerHeight);
  if (asp < 0.72) return 58;
  if (asp < 1.05) return 52;
  return 46;
};

const camera = new THREE.PerspectiveCamera(getResponsiveFov(), window.innerWidth / window.innerHeight, 0.08, 220);
camera.position.set(-1.8, 2.35, 11.8);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.09;
controls.rotateSpeed = 0.36;
controls.zoomSpeed = 0.52;
controls.enablePan = false;
controls.enabled = false;
controls.minDistance = 1.8;
controls.maxDistance = 5.2;
controls.minPolarAngle = Math.PI * 0.30;
controls.maxPolarAngle = Math.PI * 0.52;
controls.minAzimuthAngle = -Infinity;
controls.maxAzimuthAngle = Infinity;

const hemiLight = new THREE.HemisphereLight('#ffe9cc', '#2c3a23', 0.86);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#ffe2b2', 2.25);
sunLight.position.set(16, 18, 12);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 75;
sunLight.shadow.camera.left = -22;
sunLight.shadow.camera.right = 22;
sunLight.shadow.camera.top = 22;
sunLight.shadow.camera.bottom = -22;
sunLight.shadow.bias = -0.00045;
sunLight.shadow.normalBias = 0.028;
scene.add(sunLight);
scene.add(sunLight.target);

// Warm interior shadow-casting directional key light inside the Hojreh (real crisp shadows under sacks, abacus & stacked order pallet!)
const interiorShadowLight = new THREE.DirectionalLight('#ffd794', 0.85);
interiorShadowLight.position.set(1.8, 3.45, -54.5);
interiorShadowLight.target.position.set(-0.4, 0.4, -57.2);
interiorShadowLight.castShadow = true;
interiorShadowLight.shadow.mapSize.set(1024, 1024);
interiorShadowLight.shadow.camera.near = 0.4;
interiorShadowLight.shadow.camera.far = 14;
interiorShadowLight.shadow.camera.left = -5.5;
interiorShadowLight.shadow.camera.right = 5.5;
interiorShadowLight.shadow.camera.top = 5.5;
interiorShadowLight.shadow.camera.bottom = -5.5;
interiorShadowLight.shadow.bias = -0.0006;
interiorShadowLight.shadow.normalBias = 0.025;
scene.add(interiorShadowLight);
scene.add(interiorShadowLight.target);

const pavLight = new THREE.PointLight('#ffd28c', 4.2, 11, 2);
pavLight.position.set(-2.4, 2.55, -19.5);
scene.add(pavLight);

const truckHeadlight = new THREE.PointLight('#ffe5a8', 0, 14, 2);
scene.add(truckHeadlight);

// Calibrated Warm Cinema Interior Hojreh Lighting (rich shadow depth + zero blown-out white grains!)
const addWarmLight = (pos, intensity, dist, color = '#ffd38a') => {
  const l = new THREE.PointLight(color, intensity, dist, 2);
  l.position.set(...pos);
  scene.add(l);
  return l;
};
// Exterior facade lanterns & storefront gooseneck brass sign wash lamps (brightness adapts to live Babol day/rain/night!)
const extLanternLights = [
  addWarmLight([-1.04, 2.22, -50.45], 2.2, 10, '#ffc76b'),
  addWarmLight([ 1.04, 2.22, -50.45], 2.2, 10, '#ffc76b'),
  addWarmLight([-2.42, 2.40, -48.60], 2.4, 8.5, '#ffcf82'),
];
// Architectural warm 2700K grazing lights from the 3 overhead brass gooseneck lamps onto the 3D brass storefront sign!
const extSignLamps = [
  addWarmLight([-1.64, 3.86, -49.95], 1.8, 5.5, '#ffd484'),
  addWarmLight([ 0.00, 4.00, -49.90], 2.2, 6.2, '#ffd98c'),
  addWarmLight([ 1.64, 3.86, -49.95], 1.8, 5.5, '#ffd484'),
];
addWarmLight([-2.05, 2.25, -51.62], 4.2, 6.2, '#ffdfa4');
addWarmLight([ 2.05, 2.25, -51.62], 4.2, 6.2, '#ffdfa4');
// Warm hanging Persian brass lanterns inside Hojreh
addWarmLight([ 0.00, 2.88, -53.20], 7.4, 10.5, '#ffd48c');
addWarmLight([ 0.00, 2.88, -56.00], 7.8, 10.5, '#ffd48c');
addWarmLight([ 0.00, 2.88, -58.60], 7.2, 10.5, '#ffd082');
// Museum-grade soft warm grazing gallery lights for the 3D arched brass interior statement sign on rear wall!
addWarmLight([ 0.00, 2.75, -59.75], 2.2, 5.4, '#ffd68c');
addWarmLight([ 0.00, 1.85, -59.80], 1.5, 4.2, '#ffd082');
// Raking warm accent along the 5 open burlap sacks so burlap weave & rice grains have crisp 3D depth!
addWarmLight([-0.95, 2.15, -54.10], 3.2, 7.0, '#ffe4b4');
addWarmLight([-0.95, 2.15, -56.90], 3.2, 7.0, '#ffe4b4');
// Gallery frames, rear counter abacus/scale & indoor flat-sack order pallet accent lighting!
addWarmLight([ 2.15, 2.15, -55.50], 4.6, 8.5, '#ffe3ae');
addWarmLight([-0.95, 1.58, -59.05], 4.2, 5.5, '#ffc86e');
addWarmLight([ 0.48, 1.66, -58.75], 3.2, 4.5, '#ffe0a4');
addWarmLight([-1.10, 2.15, -57.76], 4.4, 6.2, '#ffdba0');

// ============================================================================
// 4. SEAMLESS 360 ALBORZ HORIZON + PHOTOREALISTIC ARCHVIZ NORTHERN TREES
// ============================================================================
const texLoader = new THREE.TextureLoader();
const panoTex = texLoader.load('./tex/alborz_360.webp');
panoTex.colorSpace = THREE.SRGBColorSpace;
panoTex.wrapS = THREE.RepeatWrapping;
panoTex.wrapT = THREE.ClampToEdgeWrapping;

const skyCylMat = new THREE.MeshBasicMaterial({ map: panoTex, side: THREE.BackSide, fog: false, color: '#ffffff' });
const skyCyl = new THREE.Mesh(new THREE.CylinderGeometry(86, 86, 44, 64, 1, true), skyCylMat);
skyCyl.position.set(0, 13.5, -24);
scene.add(skyCyl);

const skyCapMat = new THREE.MeshBasicMaterial({ color: '#e9cfb3', side: THREE.BackSide, fog: false });
const skyCap = new THREE.Mesh(new THREE.CircleGeometry(86.5, 48), skyCapMat);
skyCap.rotation.x = Math.PI / 2;
skyCap.position.set(0, 35.4, -24);
scene.add(skyCap);

// Soft radial shadow disc texture (grounds trees, Kanduj stilts & pickup truck naturally!)
function createSoftShadowTex() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, 'rgba(10, 14, 10, 0.62)');
  g.addColorStop(0.55, 'rgba(10, 14, 10, 0.28)');
  g.addColorStop(1, 'rgba(10, 14, 10, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  return t;
}
const shadowDiscTex = createSoftShadowTex();
const shadowDiscMat = new THREE.MeshBasicMaterial({ map: shadowDiscTex, transparent: true, depthWrite: false });

function addGroundShadow(x, y, z, rx, rz, opacity = 0.72) {
  const m = shadowDiscMat.clone();
  m.opacity = opacity;
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), m);
  disc.rotation.x = -Math.PI / 2;
  disc.position.set(x, y, z);
  scene.add(disc);
  return disc;
}

// True 3D Botanical Northern Iranian Trees (Hyrcanian Alder & Northern Poplar — ZERO 2D cutout cards, ZERO white halo!)
// Blender (x, y) -> Three.js (x, -y) — lush Gilan alder & slender northern poplar groves!
const TREE_SPECS = [
  // Flanking paddy edges
  { kind: 'alder',  x: -12.8, z:   5.5, h: 9.2,  rot: 0.3 },
  { kind: 'poplar', x: -14.2, z:  -1.5, h: 11.5, rot: 0.7 },
  { kind: 'alder',  x: -12.6, z:  -8.2, h: 8.8,  rot: 1.1 },
  { kind: 'poplar', x: -11.5, z: -13.2, h: 10.6, rot: 0.2 },
  { kind: 'alder',  x:  12.8, z:   4.2, h: 9.4,  rot: 0.8 },
  { kind: 'poplar', x:  13.8, z:  -3.5, h: 12.0, rot: 0.4 },
  { kind: 'alder',  x:  12.2, z: -10.5, h: 8.6,  rot: 1.4 },
  // Behind harvest pavilion & lining the northern country road
  { kind: 'alder',  x:  -7.8, z: -17.5, h: 9.0,  rot: 0.5 },
  { kind: 'poplar', x:  -9.2, z: -22.8, h: 11.4, rot: 1.0 },
  { kind: 'alder',  x:  -6.8, z: -26.5, h: 8.8,  rot: 0.2 },
  { kind: 'poplar', x:  -7.5, z: -33.2, h: 10.8, rot: 0.9 },
  { kind: 'alder',  x:  -7.2, z: -39.5, h: 8.5,  rot: 1.3 },
  { kind: 'poplar', x:  -9.0, z: -45.5, h: 10.2, rot: 0.4 },
  { kind: 'alder',  x:   7.4, z: -19.8, h: 9.2,  rot: 0.6 },
  { kind: 'poplar', x:   8.6, z: -24.5, h: 11.6, rot: 1.2 },
  { kind: 'alder',  x:   6.8, z: -29.5, h: 9.0,  rot: 0.3 },
  { kind: 'poplar', x:   7.6, z: -36.0, h: 11.0, rot: 0.8 },
  { kind: 'alder',  x:   7.4, z: -42.5, h: 8.4,  rot: 1.5 },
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
    m.roughness = 0.64;
    m.metalness = 0.0;
    m.envMapIntensity = 0.72;
    if (m.map) {
      m.map.anisotropy = 8;
      m.map.colorSpace = THREE.SRGBColorSpace;
    }
    // Preserve baked spherical canopy normals on BOTH faces so foliage shades as one velvety 3D volume (zero dark backface flips!)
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
    m.envMapIntensity = 0.55;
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

    // Alpha-cutout depth material so sunlight casts crisp dappled leaf shadows onto ground & road!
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
        x: sp.x,
        y: -0.10,
        z: sp.z,
        rotY: sp.rot,
        sx: sxz,
        sy: sc,
        sz: sxz,
        phase: idx * 1.31 + (spec.kind === 'poplar' ? 2.4 : 0.0),
      };
      entries.push(entry);

      _treeDummy.position.set(entry.x, entry.y, entry.z);
      _treeDummy.rotation.set(0, entry.rotY, 0);
      _treeDummy.scale.set(entry.sx, entry.sy, entry.sz);
      _treeDummy.updateMatrix();
      barkInst.setMatrixAt(idx, _treeDummy.matrix);
      leafInst.setMatrixAt(idx, _treeDummy.matrix);

      const tint = new THREE.Color(spec.tints[idx % spec.tints.length]);
      leafInst.setColorAt(idx, tint);

      const sr = spec.kind === 'alder' ? sp.h * 0.34 : sp.h * 0.17;
      addGroundShadow(sp.x, -0.09, sp.z, sr, sr, 0.46);
    });

    barkInst.instanceMatrix.needsUpdate = true;
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    scene.add(barkInst, leafInst);
    instancedTreeGroups.push({ barkInst, leafInst, entries });
  }
}

// Ground shadows beneath Kanduj granary island & pavilion!
addGroundShadow(4.8, 0.22, -8.5, 2.3, 2.3, 0.45);

// Dynamic contact shadow disc traveling beneath the pickup truck!
const pickupShadow = addGroundShadow(1.65, 0.04, -19.8, 1.55, 2.75, 0.68);

// ============================================================================
// 5. PHOTOREALISTIC FLOODED PADDY WATER SHADER (CHAPTER 1 -> 2)
// ============================================================================
const waterUniforms = {
  uTime: { value: 0 },
  uWaterAlpha: { value: 0.94 },
  uPlantProg: { value: 0.0 },
  uRain: { value: 0.0 },
  uSkyColor: { value: new THREE.Color('#c8d4dc') },
  uDeepColor: { value: new THREE.Color('#1d3326') },
};

const waterMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: waterUniforms,
  vertexShader: `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uWaterAlpha;
    uniform float uPlantProg;
    uniform float uRain;
    uniform vec3 uSkyColor;
    uniform vec3 uDeepColor;
    varying vec3 vWorldPos;

    void main() {
      if (uWaterAlpha < 0.01) discard;
      vec2 p = vWorldPos.xz;
      float w1 = sin(p.x * 3.8 + uTime * 1.45 + cos(p.y * 2.4 - uTime * 0.9)) * 0.5;
      float w2 = cos(p.y * 4.6 - uTime * 1.15 + sin(p.x * 3.1)) * 0.5;
      // Subtle organic raindrop splash rings on flooded paddy when raining in Babol!
      vec2 cell = floor(p * 1.35);
      vec2 f = fract(p * 1.35) - 0.5;
      float hsh = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
      float rt = fract(uTime * 0.85 + hsh);
      float ring = sin((length(f) - rt * 0.48) * 38.0) * exp(-length(f) * 6.5) * (1.0 - rt) * uRain;
      float rowZ = mix(11.0, -11.5, clamp(uPlantProg, 0.0, 1.0));
      float dRow = abs(p.y - rowZ);
      float plantRing = sin(dRow * 14.0 - uTime * 5.2) * exp(-dRow * 1.1) * (1.0 - smoothstep(0.85, 1.0, uPlantProg));

      vec3 N = normalize(vec3((w1 + plantRing) * 0.05 + ring * 0.14, 1.0, (w2 + plantRing) * 0.05 + ring * 0.14));
      vec3 V = normalize(cameraPosition - vWorldPos);
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.1);
      vec3 reflSky = mix(vec3(0.46, 0.56, 0.52), uSkyColor, smoothstep(-10.0, 10.0, p.y * 0.6 + w1 * 1.5));
      vec3 sunDir = normalize(vec3(0.35, 0.28, -0.88));
      vec3 H = normalize(sunDir + V);
      float spec = pow(max(dot(N, H), 0.0), 54.0) * (0.72 - uRain * 0.35);

      vec3 col = mix(uDeepColor, reflSky, clamp(0.42 + fresnel * 0.55, 0.0, 0.96));
      col += vec3(1.0, 0.96, 0.88) * (spec + max(0.0, plantRing) * 0.16 + max(0.0, ring) * 0.22);
      gl_FragColor = vec4(col, uWaterAlpha * (0.82 + fresnel * 0.16));
    }
  `,
});

const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(23.4, 28.4, 1, 1), waterMat);
waterMesh.rotation.x = -Math.PI / 2;
waterMesh.position.set(0, 0.025, 0.5);
scene.add(waterMesh);

// ============================================================================
// 6. BOTANICALLY ACCURATE MAZANDARAN TAROM HASHEMI RICE FIELD (2 DRAW CALLS!)
//    Layer A: Slender arching linear rice leaves + hollow jointed culm stalks
//    Layer B: 16,000+ true drooping golden rice panicles (Oryza sativa) with
//             individual ribbed paddy grains (شلتوک) emerging, filling & bowing!
// ============================================================================
function createRiceStalksGeometry() {
  const positions = [];
  const normals = [];
  const meta = []; // (t_along, is_culm, blade_seed)
  const indices = [];
  let vBase = 0;

  // Slender linear rice leaf (real Oryza sativa width ~1.0-1.3cm — NOT chunky wide grass!)
  const addSlenderLeaf = (angle, baseR, lean, height, halfW, archPow, seed) => {
    const segs = 6;
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const px = -sa, pz = ca;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      // Graceful arching fountain curve: rises erect from basal sheath, curves out & gently droops at tip
      const y = height * (Math.sin(t * Math.PI * 0.56) - 0.08 * Math.pow(t, 2.8));
      const arch = baseR + lean * Math.pow(t, archPow);
      const cx = ca * arch, cz = sa * arch;
      // Narrow slender blade tapering smoothly to a fine pointed tip
      const w = halfW * Math.sin(Math.min(1, 0.14 + t * 0.86) * Math.PI) * (1.0 - t * 0.42);
      // Slight V-fold midrib relief (3 vertices per row? Keep crisp 2-vert with subtle upward-tilted normal!)
      const nx = ca * 0.35, ny = 0.86, nz = sa * 0.35;
      positions.push(cx - px * w, y, cz - pz * w, cx + px * w, y, cz + pz * w);
      normals.push(nx - px * 0.25, ny, nz - pz * 0.25, nx + px * 0.25, ny, nz + pz * 0.25);
      meta.push(t, 0.0, seed, t, 0.0, seed);
    }
    for (let i = 0; i < segs; i++) {
      const a = vBase + i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
    vBase += (segs + 1) * 2;
  };

  // Slender erect productive rice culm (hollow jointed stem rising straight into panicle base)
  const addCulm = (angle, baseR, lean, height, seed) => {
    const segs = 4;
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const px = -sa, pz = ca;
    const halfW = 0.0046;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const y = height * t;
      const arch = baseR + lean * (t * t);
      const cx = ca * arch, cz = sa * arch;
      const w = halfW * (1.0 - t * 0.32);
      positions.push(cx - px * w, y, cz - pz * w, cx + px * w, y, cz + pz * w);
      normals.push(ca * 0.2, 0.96, sa * 0.2, ca * 0.2, 0.96, sa * 0.2);
      meta.push(t, 1.0, seed, t, 1.0, seed);
    }
    for (let i = 0; i < segs; i++) {
      const a = vBase + i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
    vBase += (segs + 1) * 2;
  };

  // 13 slender arching leaves per hill (outer lower arch + inner taller flag leaves)
  for (let bi = 0; bi < 13; bi++) {
    const ang = bi * 2.39996 + 0.18; // golden angle natural rosette
    const isOuter = bi < 8;
    const baseR = isOuter ? 0.024 : 0.012;
    const lean = isOuter ? (0.24 + (bi % 3) * 0.055) : (0.12 + (bi % 2) * 0.045);
    const h = isOuter ? (0.64 + (bi % 3) * 0.08) : (0.76 + (bi % 3) * 0.07);
    const hw = isOuter ? 0.0068 : 0.0056;
    addSlenderLeaf(ang, baseR, lean, h, hw, isOuter ? 1.75 : 2.05, (bi * 0.17) % 1.0);
  }
  // 5 slender productive culm stems supporting the 5 heavy drooping panicles
  const culmDefs = [
    { ang: 0.35, baseR: 0.018, lean: 0.09, h: 0.68 },
    { ang: 1.62, baseR: 0.020, lean: 0.10, h: 0.64 },
    { ang: 2.88, baseR: 0.017, lean: 0.08, h: 0.71 },
    { ang: 4.14, baseR: 0.021, lean: 0.11, h: 0.62 },
    { ang: 5.40, baseR: 0.018, lean: 0.09, h: 0.67 },
  ];
  culmDefs.forEach((c, idx) => addCulm(c.ang, c.baseR, c.lean, c.h, 0.2 * idx));

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute('aMeta', new THREE.Float32BufferAttribute(meta, 3));
  g.setIndex(indices);
  return { geom: g, culmDefs };
}

function createRicePaniclesGeometry(culmDefs) {
  // Exact stem pivot measured from rice_panicle.webp (u_stem=0.354, v_bot=0.048, v_top=0.927)
  const U_STEM = 0.354;
  const V_BOT = 0.048;
  const V_TOP = 0.927;

  const positions = [];
  const uvs = [];
  const meta = []; // (v_norm_along_panicle, outDirX, outDirZ)
  const indices = [];
  let vBase = 0;

  const addPanicleCard = (baseX, baseY, baseZ, yaw, cardW, cardH, flipU, tiltOut) => {
    // 3x3 curved 3D card anchored cleanly at stem bottom (u = U_STEM, v = V_BOT)
    const cols = 3, rows = 4;
    const ca = Math.cos(yaw), sa = Math.sin(yaw);
    // Outward panicle droop direction (along +cardX when unflipped, -cardX when flipped)
    const dirSign = flipU ? -1.0 : 1.0;
    const outX = ca * dirSign;
    const outZ = sa * dirSign;

    for (let r = 0; r <= rows; r++) {
      const vt = r / rows; // 0 at stem base -> 1 at heavy grain tip
      const vUV = V_BOT + vt * (V_TOP - V_BOT);
      // Graceful forward pitch + gentle natural cup across the panicle width
      const liftY = vt * cardH;
      const forwardBow = (vt * vt) * cardH * tiltOut;
      for (let c = 0; c <= cols; c++) {
        const ut = c / cols; // 0..1 across card
        const uUV = flipU ? (1.0 - ut) : ut;
        // Local horizontal offset relative to stem pivot
        const localX = (ut - (flipU ? (1.0 - U_STEM) : U_STEM)) * cardW;
        // Subtle 3D transverse cup so the panicle catches light volumetrically
        const cup = -Math.abs(ut - 0.5) * cardW * 0.14;
        const wx = baseX + ca * (localX + dirSign * forwardBow) - sa * cup;
        const wz = baseZ + sa * (localX + dirSign * forwardBow) + ca * cup;
        const wy = baseY + liftY - (vt * vt) * cardH * 0.10;
        positions.push(wx, wy, wz);
        uvs.push(uUV, vUV);
        meta.push(vt, outX, outZ);
      }
    }
    const stride = cols + 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = vBase + r * stride + c;
        const b = a + 1;
        const d = a + stride;
        const e = d + 1;
        indices.push(a, b, d, b, e, d);
      }
    }
    vBase += (rows + 1) * (cols + 1);
  };

  // Mount 5 plump 3D crossed-arch golden rice panicles directly atop the 5 culms per hill!
  culmDefs.forEach((c, idx) => {
    const ca = Math.cos(c.ang), sa = Math.sin(c.ang);
    const tipR = c.baseR + c.lean;
    const bx = ca * tipR;
    const bz = sa * tipR;
    const by = c.h - 0.05; // slightly overlap stem inside culm sheath!
    const cardW = 0.44 + (idx % 3) * 0.045;
    const cardH = 0.48 + (idx % 2) * 0.055;
    // Primary botanical panicle card radiating outward along culm angle
    addPanicleCard(bx, by, bz, c.ang, cardW, cardH, false, 0.17);
    // Secondary angled crossing panicle card (±52°) so every head reads full 3D from ALL angles!
    addPanicleCard(bx, by - 0.02, bz, c.ang + 0.88, cardW * 0.90, cardH * 0.92, true, 0.14);
  });

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('aMeta', new THREE.Float32BufferAttribute(meta, 3));
  g.setIndex(indices);
  return g;
}

const riceUniforms = {
  uTime: { value: 0 },
  uPlant: { value: 0.0 },
  uGrow: { value: 0.0 },
  uHarvest: { value: 0.0 },
  uSunCol: { value: new THREE.Color('#ffe8b8') },
  uAmbCol: { value: new THREE.Color('#6b7b86') },
  uSunDir: { value: new THREE.Vector3(0.45, 0.72, 0.52).normalize() },
  uPanicleMap: { value: null },
};

function createInstancedRiceField() {
  const { geom: stalkGeom, culmDefs } = createRiceStalksGeometry();
  const panicleGeom = createRicePaniclesGeometry(culmDefs);

  const panicleTex = texLoader.load('./tex/rice_panicle.webp');
  panicleTex.colorSpace = THREE.SRGBColorSpace;
  panicleTex.anisotropy = 8;
  riceUniforms.uPanicleMap.value = panicleTex;

  const spots = [];
  let seed = 1337;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  for (let gz = 12.6; gz >= -12.6; gz -= 0.42) {
    for (let gx = -10.4; gx <= 10.4; gx += 0.38) {
      if (Math.abs(gz - (-1.2)) < 0.72) continue;
      if (gz > -0.5 && Math.abs(gx - (-4.2)) < 0.65) continue;
      const dxHut = gx - 4.8, dzHut = gz - (-8.5);
      if (dxHut * dxHut + dzHut * dzHut < 9.6) continue;

      const jx = gx + (rnd() - 0.5) * 0.14;
      const jz = gz + (rnd() - 0.5) * 0.14;
      const rowOrder = clamp01((12.6 - jz) / 25.2);
      spots.push({ x: jx, z: jz, rowOrder, rot: rnd() * Math.PI * 2, sc: 0.86 + rnd() * 0.30, ph: rnd() * 6.28 });
    }
  }

  const count = spots.length;
  const rowOrders = new Float32Array(count);
  const phases = new Float32Array(count);
  const dummy = new THREE.Object3D();

  // --- LAYER A: SLENDER RICE LEAVES & JOINTED CULM STALKS ---
  const stalkMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: riceUniforms,
    vertexShader: `
      attribute vec3 aMeta;
      attribute float aRowOrder;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPlant;
      uniform float uGrow;
      uniform float uHarvest;
      varying float vHeight;
      varying float vCulm;
      varying float vRipen;
      varying float vShade;
      varying vec3 vNorm;

      void main() {
        float planted = smoothstep(aRowOrder - 0.10, aRowOrder + 0.04, uPlant * 1.12);
        float stalkH = mix(0.28, 1.06, uGrow) * planted;
        float harvWave = smoothstep(1.0 - aRowOrder - 0.18, 1.0 - aRowOrder + 0.08, uHarvest * 1.18);
        float finalH = mix(stalkH, 0.18 * planted, harvWave);

        vec3 pos = position;
        pos.y *= finalH;
        // Young seedlings stand compact & narrow; mature tillering opens out into a lush rice fountain!
        pos.xz *= mix(0.45, 1.02, smoothstep(0.0, 0.65, uGrow)) * planted;

        vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sway = sin(uTime * 1.55 + worldBase.x * 0.42 + worldBase.z * 0.36 + aPhase) * 0.095 * aMeta.x * aMeta.x * finalH;
        pos.x += sway;
        pos.z += sway * 0.42;
        // Mature stalks gently bend under ripening canopy weight
        pos.y -= 0.06 * uGrow * aMeta.x * aMeta.x * (1.0 - harvWave);

        vHeight = aMeta.x;
        vCulm = aMeta.y;
        vRipen = clamp(uGrow * 1.12 - (1.0 - aRowOrder) * 0.10 + harvWave * 0.35, 0.0, 1.0);
        vShade = 0.78 + 0.22 * sin(aPhase + worldBase.x * 0.85 + aMeta.z * 6.28);
        vNorm = normalize(mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSunCol;
      uniform vec3 uAmbCol;
      uniform vec3 uSunDir;
      varying float vHeight;
      varying float vCulm;
      varying float vRipen;
      varying float vShade;
      varying vec3 vNorm;
      void main() {
        // Linear-space botanical albedo (matches MeshStandardMaterial + ACES tone mapping + sRGB encoding!)
        vec3 baseGreen = mix(vec3(0.03, 0.14, 0.02), vec3(0.11, 0.34, 0.045), vHeight);
        // Realistic senescing paddy leaves (olive-green basal sheaths -> warm golden straw flag leaves!)
        vec3 ripeLeaf  = mix(vec3(0.11, 0.17, 0.035), vec3(0.46, 0.33, 0.075), smoothstep(0.15, 0.95, vHeight));
        vec3 ripeCulm  = mix(vec3(0.18, 0.21, 0.05), vec3(0.58, 0.42, 0.10), vHeight);
        vec3 ripeCol   = mix(ripeLeaf, ripeCulm, vCulm);
        vec3 albedo = mix(baseGreen, ripeCol, smoothstep(0.32, 0.96, vRipen));

        float ndl = max(0.0, dot(normalize(vNorm), uSunDir)) * 0.58 + 0.42;
        vec3 light = uAmbCol * 0.95 + uSunCol * ndl * 1.05;
        vec3 col = albedo * light * (0.58 + 0.50 * vHeight) * vShade;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  // --- LAYER B: TRUE 3D ARCHED & DROOPING GOLDEN TAROM HASHEMI RICE PANICLES ---
  const panicleMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: riceUniforms,
    vertexShader: `
      attribute vec3 aMeta; // (vt_along_panicle, outX, outZ)
      attribute float aRowOrder;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPlant;
      uniform float uGrow;
      uniform float uHarvest;
      varying vec2 vUv;
      varying float vT;
      varying float vRipen;
      varying float vShade;

      void main() {
        float planted = smoothstep(aRowOrder - 0.10, aRowOrder + 0.04, uPlant * 1.12);
        float harvWave = smoothstep(1.0 - aRowOrder - 0.18, 1.0 - aRowOrder + 0.08, uHarvest * 1.18);
        // Panicles emerge during heading stage (uGrow 0.26 -> 0.88) and vanish cleanly when harvested!
        float emerge = smoothstep(0.26, 0.78, uGrow) * planted * (1.0 - harvWave);
        float stalkH = mix(0.28, 1.06, uGrow) * planted;

        vec3 pos = position;
        // Scale panicle size smoothly out of the culm sheath from 0 -> full heavy plumpness!
        float baseH = 0.62;
        vec3 rel = pos - vec3(0.0, baseH, 0.0);
        rel *= mix(0.0, 1.08, emerge);

        // PHYSICAL GRAVITY DROOP: light milky-green panicles stand taller; heavy ripe golden grains bow gracefully!
        float ripen = clamp((uGrow - 0.30) / 0.68 - (1.0 - aRowOrder) * 0.08, 0.0, 1.0);
        float droop = smoothstep(0.35, 1.0, ripen) * aMeta.x * aMeta.x;
        rel.y -= droop * 0.16;
        rel.x += aMeta.y * droop * 0.09;
        rel.z += aMeta.z * droop * 0.09;

        pos = vec3(0.0, baseH * stalkH, 0.0) + rel;
        pos.xz *= mix(0.55, 1.02, smoothstep(0.0, 0.65, uGrow)) * planted;

        // Heavy weighted breeze wave across the golden sea of panicles
        vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sway = sin(uTime * 1.55 + worldBase.x * 0.42 + worldBase.z * 0.36 + aPhase) * (0.09 + 0.055 * aMeta.x) * stalkH;
        pos.x += sway;
        pos.z += sway * 0.42;

        // Cull completely when hidden (before heading or after harvest)
        if (emerge < 0.01) pos = vec3(0.0, -5.0, 0.0);

        vUv = uv;
        vT = aMeta.x;
        vRipen = ripen;
        vShade = 0.84 + 0.18 * sin(aPhase * 1.3 + worldBase.z * 0.9);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uPanicleMap;
      uniform vec3 uSunCol;
      uniform vec3 uAmbCol;
      varying vec2 vUv;
      varying float vT;
      varying float vRipen;
      varying float vShade;

      void main() {
        vec4 tex = texture2D(uPanicleMap, vUv);
        if (tex.a < 0.42) discard;

        // tex.rgb is already linear from WebGL2 SRGB8_ALPHA8! Preserve crisp ribbed grain shading!
        vec3 ripeGoldTex = tex.rgb;
        float lum = dot(ripeGoldTex, vec3(0.299, 0.587, 0.114));
        // Milky heading stage: deep natural northern emerald-green grains preserving every ribbed husk highlight
        vec3 milkyGreen = vec3(0.095, 0.27, 0.028) * (0.42 + 1.28 * lum);
        // Dough stage: warm olive-straw transition
        vec3 doughStraw = vec3(0.40, 0.36, 0.075) * (0.48 + 1.18 * lum);

        vec3 albedo = mix(milkyGreen, doughStraw, smoothstep(0.05, 0.50, vRipen));
        albedo = mix(albedo, ripeGoldTex * vec3(1.12, 0.96, 0.74), smoothstep(0.40, 0.90, vRipen));

        // Rich top-to-bottom volumetric wave shading across the drooping golden panicles
        vec3 light = uAmbCol * 0.92 + uSunCol * (0.58 + 0.62 * vT);
        vec3 col = albedo * light * (0.56 + 0.56 * vT) * vShade;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const stalkMesh = new THREE.InstancedMesh(stalkGeom, stalkMat, count);
  const panicleMesh = new THREE.InstancedMesh(panicleGeom, panicleMat, count);
  for (let i = 0; i < count; i++) {
    const s = spots[i];
    dummy.position.set(s.x, -0.02, s.z);
    dummy.rotation.set(0, s.rot, 0);
    dummy.scale.setScalar(s.sc);
    dummy.updateMatrix();
    stalkMesh.setMatrixAt(i, dummy.matrix);
    panicleMesh.setMatrixAt(i, dummy.matrix);
    rowOrders[i] = s.rowOrder;
    phases[i] = s.ph;
  }
  const rowAttr = new THREE.InstancedBufferAttribute(rowOrders, 1);
  const phAttr = new THREE.InstancedBufferAttribute(phases, 1);
  stalkGeom.setAttribute('aRowOrder', rowAttr);
  stalkGeom.setAttribute('aPhase', phAttr);
  panicleGeom.setAttribute('aRowOrder', rowAttr);
  panicleGeom.setAttribute('aPhase', phAttr);
  stalkMesh.frustumCulled = false;
  panicleMesh.frustumCulled = false;
  scene.add(stalkMesh, panicleMesh);
}
createInstancedRiceField();

// Floating Sunbeam Dew / Golden Harvest Chaff Motes
function createAtmosphereMotes() {
  const n = 340;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3 + 0] = (Math.random() - 0.5) * 18;
    pos[i * 3 + 1] = 0.5 + Math.random() * 4.2;
    pos[i * 3 + 2] = 10 - Math.random() * 72;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: '#ffebb8', size: 0.048, transparent: true, opacity: 0.48, depthWrite: false });
  const pts = new THREE.Points(g, m);
  scene.add(pts);
  return pts;
}
const motes = createAtmosphereMotes();

// Photorealistic Exterior Falling Rain Curtain (strictly OUTSIDE the Hojreh roof: Z >= -50.75!)
const RAIN_MAX_DROPS = 1700;
const rainDrops = [];
const rainPositions = new Float32Array(RAIN_MAX_DROPS * 6);
function createBabolRainSystem() {
  for (let i = 0; i < RAIN_MAX_DROPS; i++) {
    rainDrops.push({
      x: (Math.random() - 0.5) * 28,
      y: Math.random() * 12,
      z: 14 - Math.random() * 64.7, // Strictly exterior: +14 .. -50.7 (never rains inside Hojreh!)
      speed: 11.5 + Math.random() * 5.0,
      len: 0.34 + Math.random() * 0.28,
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const m = new THREE.LineBasicMaterial({
    color: '#dce8f2',
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(g, m);
  lines.frustumCulled = false;
  lines.visible = false;
  scene.add(lines);
  return { lines, geom: g, mat: m };
}
const babolRain = createBabolRainSystem();

// Photorealistic Exterior Falling Snowflakes (strictly OUTSIDE the Hojreh roof: Z >= -50.75!)
const SNOW_MAX_FLAKES = 1200;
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
      x: (Math.random() - 0.5) * 28,
      y: Math.random() * 12,
      z: 14 - Math.random() * 64.7,
      speed: 1.05 + Math.random() * 0.95,
      sway: Math.random() * Math.PI * 2,
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const m = new THREE.PointsMaterial({
    map: tex,
    color: '#f4f9ff',
    size: 0.16,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  pts.visible = false;
  scene.add(pts);
  return { pts, geom: g, mat: m };
}
const babolSnow = createBabolSnowSystem();
const wetExteriorMats = [];

// ============================================================================
// 7. LOAD BLENDER 4.5 PBR GLB ASSETS (ZERO WASM/DRACO!) & CART STACKING TEMPLATES
// ============================================================================
const gltfLoader = new GLTFLoader();
const loadGLB = (url) => new Promise((resolve, reject) => gltfLoader.load(url, resolve, undefined, reject));

let manifest = null;
let pickupRoot = null;
let pickupWheels = [];
let pickupTailgate = null;
let pickupTarpGroup = null;
let pickupTarpRearFlap = null;
let pickupTarpMats = [];
let doorLeafL = null;
let doorLeafR = null;
let harvestSheaves = [];
let loadingSacks = [];
let qualitySeal = null;
let heroSackGroups = [];
let heroScoops = [];
let closedVarTemplates = [];
let orderSackPool = []; // Live stacked 3D cart sacks (1..10 indoor pallet, 11..34 outdoor pallet!)
let orderSackGroup = new THREE.Group();
scene.add(orderSackGroup);
let abacusBeads = Array.from({ length: 5 }, () => new Array(5).fill(null));
let clickableTargets = [];

function upgradeGlassAndShadows(root) {
  const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        for (const k of ['map', 'emissiveMap', 'normalMap']) {
          if (m[k]) {
            m[k].anisotropy = maxAniso;
            m[k].needsUpdate = true;
          }
        }
        // Keep deep velvet-matte emerald sign plates free of milky IBL specular glare so slogans stay razor-sharp!
        if (obj.name === 'EXT_SIGN_PANEL' || obj.name === 'INT_SIGN_SUB') {
          m.envMapIntensity = 0.12;
          m.roughness = 0.88;
          m.metalness = 0.0;
          m.needsUpdate = true;
        }
      }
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
    // 1) Floating 3D-projected clickable pin above each open burlap sack!
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'sack-pin';
    pin.innerHTML = `<strong>${label}</strong><span>${faNum(p.price_rials)} ریال</span>`;
    pin.addEventListener('click', () => openProductDrawer(idx));
    pin.addEventListener('pointerenter', () => { hoveredSackIdx = idx; });
    pin.addEventListener('pointerleave', () => { if (hoveredSackIdx === idx) hoveredSackIdx = -1; });
    sackPinsLayer.appendChild(pin);
    sackPinEls.push(pin);

    // 2) Mobile thumb quick-select chip right above bottom dock!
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
    const omUrl = 'https://api.open-meteo.com/v1/forecast?latitude=36.5513&longitude=52.6790&current=temperature_2m,relative_humidity_2m,is_day,rain,showers,snowfall,weather_code,cloud_cover,wind_speed_10m&timezone=Asia%2FTehran';
    const omRes = await fetch(omUrl, { cache: 'no-store' });
    if (omRes.ok) {
      const om = await omRes.json();
      const cur = om.current || {};
      const code = Number(cur.weather_code || 0);
      const rainMm = Number(cur.rain || 0) + Number(cur.showers || 0);
      const snowCm = Number(cur.snowfall || 0);
      const isSnow = snowCm > 0 || [71,73,75,77,85,86].includes(code);
      const isRain = !isSnow && (rainMm > 0 || [51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(code));
      const hStr = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tehran', hour: 'numeric', hour12: false }).format(new Date());
      const hr = Number(hStr) || 12;
      const isDay = Boolean(cur.is_day);
      const phase = !isDay ? 'night' : (hr < 7 ? 'dawn' : (hr >= 17 ? 'golden' : 'day'));
      liveWeather = {
        ...liveWeather,
        live: true,
        is_day: isDay,
        phase,
        condition: isSnow ? 'snow' : (isRain ? 'rain' : (Number(cur.cloud_cover || 0) >= 65 ? 'cloudy' : 'clear')),
        label_fa: isSnow ? 'برفی' : (isRain ? 'بارانی' : (Number(cur.cloud_cover || 0) >= 65 ? 'ابری' : 'آفتابی')),
        temp_c: cur.temperature_2m ?? null,
        cloud_cover: Number(cur.cloud_cover ?? 50),
        wind_kmh: Number(cur.wind_speed_10m ?? 8),
        rain_intensity: isRain ? Math.min(1, Math.max(0.45, rainMm / 3.0)) : 0,
        snow_intensity: isSnow ? Math.min(1, Math.max(0.55, snowCm / 1.5)) : 0,
      };
      applyLiveWeatherSurfaceEffects();
      return;
    }
  } catch {}
  // Offline fallback: at minimum always honor true Asia/Tehran local hour (never show night at noon!)
  try {
    const hStr = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tehran', hour: 'numeric', hour12: false }).format(new Date());
    const hr = Number(hStr) || 12;
    liveWeather.is_day = hr >= 6 && hr < 18;
    liveWeather.phase = hr >= 5 && hr < 7 ? 'dawn' : (hr >= 7 && hr < 17 ? 'day' : (hr >= 17 && hr < 19 ? 'golden' : 'night'));
  } catch {}
  applyLiveWeatherSurfaceEffects();
}

function applyLiveWeatherSurfaceEffects() {
  const rain = clamp01(Number(liveWeather.rain_intensity || 0));
  const snow = clamp01(Number(liveWeather.snow_intensity || 0)) || (liveWeather.condition === 'snow' ? 0.8 : 0);
  const cond = String(liveWeather.condition || '');
  const needsTarp = rain > 0.05 || snow > 0.05 || ['rain', 'drizzle', 'storm', 'snow', 'sleet'].includes(cond);

  waterUniforms.uRain.value = rain;
  babolRain.lines.visible = rain > 0.05 && snow <= 0.05;
  babolRain.mat.opacity = 0.22 + rain * 0.26;
  babolSnow.pts.visible = snow > 0.05;
  babolSnow.mat.opacity = 0.52 + snow * 0.38;

  // Automatically equip waterproof canvas tarpaulin on pickup bed whenever Babol is rainy or snowy so rice stays dry!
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

  // Dampen outdoor brick plaza, country road & pickup paint roughness when Babol is rainy!
  for (const rec of wetExteriorMats) {
    rec.mat.roughness = Math.max(0.14, rec.baseRoughness - Math.max(rain, snow * 0.35) * 0.36);
  }

  // Update tasteful minimal live Babol weather indicator in topbar brand subtitle
  if (weatherMetaEl) {
    const tPart = liveWeather.temp_c != null ? `${faNum(Math.round(liveWeather.temp_c))}°` : '';
    const parts = [liveWeather.city_fa || 'بابل', tPart, liveWeather.label_fa || ''].filter(Boolean);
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
    tex.flipY = false; // glTF UV orientation: top-down matches Blender exported UV quad!
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
    dynamicPlaqueTextures[idx] = tex;
  }

  const ctx = c.getContext('2d');
  const W = c.width, H = c.height;

  // Deep roasted walnut plaque background gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1f150d');
  bg.addColorStop(0.55, '#170f09');
  bg.addColorStop(1, '#120b07');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Double aged-brass traditional bazaar border
  ctx.strokeStyle = '#d4aa54';
  ctx.lineWidth = 10;
  ctx.strokeRect(20, 20, W - 40, H - 40);
  ctx.strokeStyle = 'rgba(228, 190, 108, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // RTL Persian vector typography using live Vazirmatn font
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 1) Dynamic Product Name
  const title = p.short || shortName(p, FALLBACK_PRODUCTS[idx % 5]);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '700 92px Vazirmatn, Tahoma, sans-serif';
  ctx.fillText(title, W * 0.5, 148, W - 120);

  // 2) Dynamic Subtitle / Festival / Out-of-Stock status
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

  // Subtle gold hairline divider
  ctx.strokeStyle = 'rgba(218, 176, 88, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(150, 304);
  ctx.lineTo(W - 150, 304);
  ctx.stroke();

  // 3) Dynamic Live Price (with festival strike-through support!)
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
    // Keep floating 3D sack pins in sync with live price & name!
    const pin = sackPinEls[i];
    if (pin && p) {
      const strong = pin.querySelector('strong');
      const span = pin.querySelector('span');
      if (strong) strong.textContent = p.short;
      if (span) span.textContent = p.in_stock ? `${faNum(p.price_rials)} ریال` : 'ناموجود';
    }
    // Keep mobile quick-select chip names in sync!
    if (mobileRiceBar && mobileRiceBar.children[i] && p) {
      const sp = mobileRiceBar.children[i].querySelector('span');
      if (sp) sp.textContent = p.short;
    }
  }
  // Keep raycast hover labels in sync!
  for (const t of clickableTargets) {
    if (t.kind === 'sack' && products[t.index]) {
      const p = products[t.index];
      t.label = `${cleanName(p)} — ${faNum(p.price_rials)} ریال`;
    }
  }
  // Keep open drawer, cart totals & advanced catalog modal in sync!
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
  const cyclesFirstReady = preloadOutdoorCyclesFrames();
  loaderFill.style.width = '20%';
  loaderStatus.textContent = 'در حال آماده‌سازی شالیزار و حجرهٔ کندوج...';

  // Fetch live Babol weather non-blocking in background so slow/blocked external weather API NEVER stalls startup!
  fetchLiveBabolWeather().catch(() => {});

  try {
    const [mRes, cRes] = await Promise.all([
      fetch('./theme2_manifest.json'),
      Promise.resolve(null).catch(() => null),
      cyclesFirstReady,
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

  // Reveal Point Zero Cycles paddy IMMEDIATELY (< 0.5s!) while 3D interactive Hojreh finishes loading quietly behind the outdoor film!
  if (cinemaReadyFirst) {
    drawOutdoorCyclesFrame(scrollSmooth, true);
    loaderFill.style.width = '100%';
    setTimeout(() => loaderEl.classList.add('is-done'), 180);
  }

  loaderFill.style.width = '42%';
  loaderStatus.textContent = 'در حال بارگذاری شالیزار، کلبهٔ کندوج، درختان شمال و وانت...';
  const [paddyGltf, pickupGltf, sacksGltf, hojrehGltf, treesGltf, sheafGltf] = await Promise.all([
    loadGLB(manifest.models.paddy),
    loadGLB(manifest.models.pickup),
    loadGLB(manifest.models.sacks),
    loadGLB(manifest.models.hojreh),
    manifest.models.trees ? loadGLB(manifest.models.trees) : Promise.resolve(null),
    manifest.models.sheaf ? loadGLB(manifest.models.sheaf) : Promise.resolve(null),
  ]);

  loaderFill.style.width = '82%';
  loaderStatus.textContent = 'در حال چیدمان کیسه‌های کنفی، گالری و چرتکهٔ حجره...';
  if (treesGltf?.scene) mountPhotorealistic3DTrees(treesGltf.scene);

  upgradeGlassAndShadows(paddyGltf.scene);
  paddyGltf.scene.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    if (/Sidewalk|BazaarLane|CountryRoad|StreetCurb|MeadowGround/.test(o.name)) {
      const m = o.material;
      if (typeof m.roughness === 'number' && !wetExteriorMats.some((r) => r.mat === m)) {
        wetExteriorMats.push({ mat: m, baseRoughness: m.roughness });
      }
    }
  });
  scene.add(paddyGltf.scene);

  pickupRoot = pickupGltf.scene;
  upgradeGlassAndShadows(pickupRoot);
  pickupRoot.position.set(...manifest.pickup.start_pos);
  pickupRoot.traverse((o) => {
    if (o.name.startsWith('WHEEL_')) pickupWheels.push(o);
    if (o.name === 'TAILGATE') pickupTailgate = o;
    if (o.name === 'PICKUP_TARP_GROUP') pickupTarpGroup = o;
    if (o.name === 'PICKUP_TARP_REAR_FLAP') pickupTarpRearFlap = o;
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

  const hojreh = hojrehGltf.scene;
  upgradeGlassAndShadows(hojreh);
  hojreh.traverse((o) => {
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

  const openTemplates = [];
  let closedTpl = null, sheafTpl = null, sealTpl = null;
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
    if (o.name === 'CLOSED_SACK') closedTpl = o;
    if (o.name === 'RICE_SHEAF') sheafTpl = o;
    if (o.name === 'KANDUJ_SEAL') sealTpl = o;
  });

  const cloneClean = (tpl) => {
    const c = tpl.clone(true);
    c.position.set(0, 0, 0);
    c.rotation.set(0, 0, 0);
    c.scale.set(1, 1, 1);
    upgradeGlassAndShadows(c);
    return c;
  };

  // TRUE_PHOTOREAL_SHEAF_KOOPA_V5: Photo-accurate Mazandaran Koopa (Photo 1) + Peaked Field Stook (Photo 2) + Long Weeping Bundles (Photos 1-4)!
  let sheafStalkMesh = null;
  let sheafPanicleMesh = null;
  let koopaTpl = null;
  if (sheafGltf?.scene) {
    sheafGltf.scene.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const m = o.material.clone();
      m.metalness = 0.0;
      if (o.name.includes('Panicles')) {
        m.alphaTest = 0.34;
        m.transparent = false;
        m.side = THREE.DoubleSide;
        m.roughness = 0.74;
        m.envMapIntensity = 0.94;
        if (m.map) {
          m.map.anisotropy = 8;
          m.map.colorSpace = THREE.SRGBColorSpace;
        }
        if (m.normalMap) m.normalMap.anisotropy = 8;
        // Preserve smooth outward spherical botanical normals on BOTH sides so shadowed backfaces never crush to dark brown!
        m.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            'normal = normal * faceDirection;',
            '// preserve spherical golden rice panicle crown normal on both sides',
          );
        };
        m.customProgramCacheKey = () => 'kanduj_sheaf_panicles_v5';
        o.material = m;
        if (o.name === 'Sheaf_Panicles') sheafPanicleMesh = o;
      } else {
        m.roughness = o.name.includes('Wall') ? 0.92 : 0.86;
        m.envMapIntensity = 0.74;
        if (m.map) {
          m.map.anisotropy = 8;
          m.map.colorSpace = THREE.SRGBColorSpace;
        }
        if (m.normalMap) m.normalMap.anisotropy = 8;
        o.material = m;
        if (o.name === 'Sheaf_Stalks') sheafStalkMesh = o;
      }
    });
    sheafTpl = sheafGltf.scene.getObjectByName('RICE_SHEAF') || sheafGltf.scene;
    koopaTpl = sheafGltf.scene.getObjectByName('RICE_KOOPA') || null;
  }

  // A) Chapter 3: Authentic Mazandaran Harvest Scene (100% faithful to real northern Iran harvest photos!):
  //    1) Left & Right framing: 2 authentic layered Mazandaran "کوپا" stacks (Photo 1 — horizontal cut-straw wall + 18 real draped crown sheaves!)
  //    2) Propped bundles: 3 real hand-bound sheaves ("درز") leaning naturally beside the Koopa walls
  //    3) Foreground harvested berm: 9 long weeping bundles ("درز / چینگاله", Photos 2-4) in 3 natural criss-crossed drying piles
  if (koopaTpl) {
    const koopaSpecs = [
      { x: -3.48, y: 0.04, z: -15.42, ry: 0.42, sc: 0.96, order: 0.06 },
      { x:  4.06, y: 0.04, z: -15.72, ry: 2.85, sc: 0.78, order: 0.76 },
    ];
    for (const kp of koopaSpecs) {
      const kObj = cloneClean(koopaTpl);
      kObj.position.set(kp.x, kp.y, kp.z);
      kObj.rotation.set(0, kp.ry, 0);
      kObj.scale.setScalar(0.001);
      scene.add(kObj);
      harvestSheaves.push({ obj: kObj, order: kp.order, targetScale: kp.sc });
    }
  }

  const sheafInstanceSpecs = [];
  const _axisX = new THREE.Vector3(1, 0, 0);
  const _axisY = new THREE.Vector3(0, 1, 0);
  const _axisZ = new THREE.Vector3(0, 0, 1);

  // 3 sheaves leaning cleanly OUTSIDE against the Koopa shoulders (full tied waist + weeping golden crown clearly visible!)
  const proppedSpecs = [
    { x: -2.28, y: 0.08, z: -15.02, yaw:  1.95, leanZ: -0.18, sc: 1.00, order: 0.14 },
    { x: -2.44, y: 0.08, z: -14.62, yaw:  1.45, leanZ: -0.20, sc: 0.96, order: 0.18 },
    { x:  3.16, y: 0.08, z: -15.22, yaw: -1.65, leanZ: -0.20, sc: 0.96, order: 0.72 },
  ];
  for (const pr of proppedSpecs) {
    const q = new THREE.Quaternion().setFromAxisAngle(_axisY, pr.yaw)
      .multiply(new THREE.Quaternion().setFromAxisAngle(_axisZ, pr.leanZ));
    sheafInstanceSpecs.push({
      pos: new THREE.Vector3(pr.x, pr.y, pr.z),
      quat: q,
      targetScale: pr.sc,
      order: pr.order,
    });
  }

  // 9 long weeping horizontal bundles ("درز / چینگاله") laid naturally across the harvested edge (Photos 2, 3, 4)
  // Composed via qYaw * qLay * qRoll with sin(roll) < 0 so plumes drape gently sideways-down by gravity (zero upward hooks, zero clipping!)
  const lyingBundles = [
    // Left foreground pair (slightly fanned so each tied waist & cascading golden ear reads crisply!)
    { x: -1.98, y: 0.23, z: -14.80, pitch: 1.48, yaw:  1.25, roll: Math.PI + 0.16, sc: 1.02, order: 0.24 },
    { x: -1.12, y: 0.23, z: -15.02, pitch: 1.47, yaw: -1.38, roll: -0.16,          sc: 1.00, order: 0.30 },
    { x: -1.78, y: 0.36, z: -14.70, pitch: 1.43, yaw:  1.62, roll: Math.PI + 0.18, sc: 0.97, order: 0.36 },
    // Center hero foreground drying pile (authentic criss-crossed windrow bundles)
    { x: -0.34, y: 0.23, z: -14.62, pitch: 1.48, yaw:  1.18, roll: Math.PI + 0.16, sc: 1.03, order: 0.42 },
    { x:  0.86, y: 0.23, z: -14.90, pitch: 1.47, yaw: -1.30, roll: -0.16,          sc: 1.02, order: 0.48 },
    { x:  0.64, y: 0.36, z: -14.54, pitch: 1.42, yaw: -1.66, roll: -0.20,          sc: 0.98, order: 0.54 },
    // Right foreground pair (beside peaked stook)
    { x:  2.82, y: 0.23, z: -14.84, pitch: 1.48, yaw: -1.28, roll: -0.16,          sc: 1.02, order: 0.60 },
    { x:  1.88, y: 0.23, z: -15.10, pitch: 1.47, yaw:  1.38, roll: Math.PI + 0.16, sc: 1.00, order: 0.64 },
    { x:  2.68, y: 0.36, z: -14.80, pitch: 1.43, yaw: -1.58, roll: -0.20,          sc: 0.97, order: 0.68 },
  ];
  for (const b of lyingBundles) {
    const qYaw = new THREE.Quaternion().setFromAxisAngle(_axisY, b.yaw);
    const qLay = new THREE.Quaternion().setFromAxisAngle(_axisX, b.pitch);
    const qRoll = new THREE.Quaternion().setFromAxisAngle(_axisY, b.roll);
    const q = qYaw.multiply(qLay).multiply(qRoll);
    sheafInstanceSpecs.push({
      pos: new THREE.Vector3(b.x, b.y, b.z),
      quat: q,
      targetScale: b.sc,
      order: b.order,
    });
  }

  if (sheafStalkMesh && sheafPanicleMesh) {
    const count = sheafInstanceSpecs.length;
    const strawInst = new THREE.InstancedMesh(sheafStalkMesh.geometry, sheafStalkMesh.material, count);
    const grainInst = new THREE.InstancedMesh(sheafPanicleMesh.geometry, sheafPanicleMesh.material, count);
    strawInst.castShadow = true;
    strawInst.receiveShadow = true;
    strawInst.frustumCulled = false;
    grainInst.castShadow = true;
    grainInst.receiveShadow = true;
    grainInst.frustumCulled = false;

    const initM = new THREE.Matrix4();
    const tinyScale = new THREE.Vector3(0.001, 0.001, 0.001);
    sheafInstanceSpecs.forEach((sp, idx) => {
      initM.compose(sp.pos, sp.quat, tinyScale);
      strawInst.setMatrixAt(idx, initM);
      grainInst.setMatrixAt(idx, initM);
      harvestSheaves.push({
        inst: { strawInst, grainInst },
        idx,
        pos: sp.pos,
        quat: sp.quat,
        order: sp.order,
        targetScale: sp.targetScale,
        lastScale: -1,
      });
    });
    strawInst.instanceMatrix.needsUpdate = true;
    grainInst.instanceMatrix.needsUpdate = true;
    scene.add(strawInst, grainInst);
  } else if (sheafTpl) {
    sheafInstanceSpecs.forEach((sp) => {
      const sh = cloneClean(sheafTpl);
      sh.position.copy(sp.pos);
      sh.quaternion.copy(sp.quat);
      sh.scale.setScalar(0.001);
      scene.add(sh);
      harvestSheaves.push({ obj: sh, order: sp.order, targetScale: sp.targetScale });
    });
  }

  // B) Chapter 4: Inspected Open Burlap Sack + Golden Direct-Purchase Seal
  const scaleSack = cloneClean(openTemplates[0]);
  scaleSack.position.set(...manifest.pavilion_purchase.scale_sack_pos);
  scaleSack.scale.setScalar(1.12);
  scene.add(scaleSack);

  qualitySeal = cloneClean(sealTpl);
  qualitySeal.position.set(...manifest.pavilion_purchase.seal_target);
  qualitySeal.scale.setScalar(0.001);
  scene.add(qualitySeal);

  // C) Chapters 4 & 5: 6 Plump Stitched 10kg Sacks on dock -> Blue Pickup Bed
  const bedLocalSlots = [
    [-0.42, 0.67,  0.55], [0.00, 0.67,  0.55], [0.42, 0.67,  0.55],
    [-0.42, 0.67,  1.25], [0.00, 0.67,  1.25], [0.42, 0.67,  1.25],
  ];
  manifest.pavilion_purchase.dock_sacks.forEach((dpos, idx) => {
    const sack = cloneClean(closedTpl);
    sack.position.set(...dpos);
    sack.rotation.y = (idx % 2 === 0 ? 0.25 : -0.35);
    scene.add(sack);
    loadingSacks.push({
      obj: sack,
      dockPos: new THREE.Vector3(...dpos),
      bedLocal: new THREE.Vector3(...bedLocalSlots[idx]),
      attached: false,
    });
  });

  // D) Chapter 6: 6 Open Burlap Sacks behind the Hojreh storefront windows
  for (const ws of manifest.window_open_sacks) {
    const s = cloneClean(openTemplates[ws.index % openTemplates.length]);
    s.position.set(...ws.pos);
    s.rotation.y = ws.rotY;
    s.scale.setScalar(1.06);
    scene.add(s);
  }
  for (const px of [-2.68, 2.68]) {
    const wsh = cloneClean(sheafTpl);
    wsh.position.set(px, 0.96, -51.66);
    wsh.rotation.y = px < 0 ? 0.38 : Math.PI - 0.38;
    wsh.scale.setScalar(0.75);
    scene.add(wsh);
  }

  // E) Chapter 7: 26 Stitched 10kg Warehouse Sacks on recessed Qazaqi brick shelves
  manifest.warehouse_shelf_sacks.forEach((pos, idx) => {
    const s = cloneClean(closedTpl);
    s.position.set(...pos);
    s.rotation.y = idx < 18 ? (Math.PI * 0.5 + (idx % 3 - 1) * 0.12) : ((idx % 2 - 0.5) * 0.16);
    s.scale.setScalar(0.92);
    scene.add(s);
  });

  // F) Chapter 7: 5 HERO INTERACTIVE OPEN BURLAP RICE SACKS
  manifest.hero_sack_slots.forEach((slot, idx) => {
    const s = cloneClean(openTemplates[idx]);
    s.position.set(...slot.pos);
    s.rotation.y = slot.rotY;
    s.scale.setScalar(1.16);
    scene.add(s);
    heroSackGroups.push(s);

    // Subtle grounding shadow pad under each burlap sack on the walnut bench!
    addGroundShadow(slot.pos[0], slot.pos[1] + 0.008, slot.pos[2], 0.34, 0.34, 0.55);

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
  // Auto-sync live prices/names/stock from vansales backend every 30s & on tab focus!
  setInterval(refreshLiveCatalogue, 30000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshLiveCatalogue();
  });
  await cyclesFirstReady;
  drawOutdoorCyclesFrame(scrollSmooth, true);
  loaderFill.style.width = '100%';
  setTimeout(() => loaderEl.classList.add('is-done'), 320);
  window.__KANDUJ_THEME2_READY__ = true;
}

// ============================================================================
// 8. 7-CHAPTER SMOOTH CATMULL-ROM SCROLL CAMERA (ENDS FRAMING ALL 5 SACKS!)
// ============================================================================
const CAM_KEYS = [
  { t: 0.00, pos: new THREE.Vector3(-1.80, 2.35,  11.80), tgt: new THREE.Vector3( 1.80, 0.85,  -3.50) }, // Ch1 Sunrise paddy
  { t: 0.12, pos: new THREE.Vector3( 0.55, 1.50,   6.00), tgt: new THREE.Vector3( 2.20, 0.65,  -5.50) }, // Ch1 Planting ripples
  { t: 0.24, pos: new THREE.Vector3(-2.10, 2.05,   1.20), tgt: new THREE.Vector3( 2.40, 1.10,  -8.50) }, // Ch2 Golden growth
  { t: 0.37, pos: new THREE.Vector3(-0.65, 2.20,  -7.60), tgt: new THREE.Vector3( 0.60, 0.95, -14.80) }, // Ch3 Harvest sheaves
  { t: 0.52, pos: new THREE.Vector3(-1.25, 1.62, -16.15), tgt: new THREE.Vector3(-2.15, 0.86, -19.45) }, // Ch4 Direct Purchase & Seal
  { t: 0.63, pos: new THREE.Vector3( 0.25, 2.15, -15.55), tgt: new THREE.Vector3( 1.05, 1.08, -19.90) }, // Ch5a Sacks loading
  { t: 0.74, pos: new THREE.Vector3(-2.55, 2.25, -30.20), tgt: new THREE.Vector3( 2.05, 1.10, -34.20) }, // Ch5b Pickup drive
  { t: 0.84, pos: new THREE.Vector3(-1.35, 2.05, -42.40), tgt: new THREE.Vector3( 0.15, 2.02, -51.00) }, // Ch6 Storefront facade
  { t: 0.91, pos: new THREE.Vector3( 0.00, 1.74, -48.30), tgt: new THREE.Vector3( 0.00, 1.48, -56.00) }, // Ch7a Opening doors
  { t: 0.955,pos: new THREE.Vector3( 1.25, 1.80, -52.50), tgt: new THREE.Vector3(-0.90, 1.12, -56.20) }, // Ch7b Sweeping into Hojreh
  { t: 1.00, pos: new THREE.Vector3( 2.68, 1.90, -55.65), tgt: new THREE.Vector3(-2.10, 0.78, -55.65) }, // Ch7c ALL 5 SACKS + FLAT ORDER PALLET BESIDE THEM!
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

// REAL-TIME BABOL, MAZANDARAN ATMOSPHERE ENGINE (honors true local time of day + live rain/cloud cover!)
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
  const clouds = clamp01(Number(liveWeather.cloud_cover ?? 50) / 100);
  const foggy = liveWeather.condition === 'fog';

  if (phase === 'night') {
    return {
      bg: rain > 0.1 ? '#1e2430' : '#1b2130',
      fog: rain > 0.1 ? '#222835' : '#1f2533',
      fogD: 0.011 + rain * 0.004,
      sun: '#9eb6db',
      sunI: 0.45,
      pano: '#444b5e',
      hemiSky: '#3b4a68',
      hemiGnd: '#1b221a',
      hemiI: 0.58,
      extLantern: 7.4,
      headlight: 10.5,
      waterSky: '#3a465c',
    };
  }
  if (phase === 'dawn' || phase === 'golden') {
    return {
      bg: rain > 0.1 ? '#a8a6aa' : '#ddb58e',
      fog: rain > 0.1 ? '#b2b1b5' : '#d8b490',
      fogD: 0.0115 + rain * 0.0035,
      sun: rain > 0.1 ? '#dce0e6' : '#ffca80',
      sunI: rain > 0.1 ? 1.35 : 2.05,
      pano: rain > 0.1 ? '#bdc2ca' : '#ffe0bc',
      hemiSky: rain > 0.1 ? '#c8ced6' : '#ffdcb2',
      hemiGnd: '#36412d',
      hemiI: 0.98,
      extLantern: 3.8,
      headlight: 4.5,
      waterSky: rain > 0.1 ? '#b2bac2' : '#f5d0a8',
    };
  }
  // TRUE DAYTIME IN BABOL (07:00..16:30): NEVER dark night!
  const snow = clamp01(Number(liveWeather.snow_intensity || 0)) || (liveWeather.condition === 'snow' ? 0.8 : 0);
  if (snow > 0.05) {
    // Crisp Luminous Winter Snowy Mazandaran Daytime
    return {
      bg: '#cad6df',
      fog: '#d5e0e8',
      fogD: 0.0155 + snow * 0.003,
      sun: '#eef5fb',
      sunI: 1.55,
      pano: '#dde7ef',
      hemiSky: '#e8f1f8',
      hemiGnd: '#6b7578',
      hemiI: 1.32,
      extLantern: 3.0,
      headlight: 4.2,
      waterSky: '#cbd7e0',
    };
  }
  if (rain > 0.05) {
    // Rainy / Drizzling Caspian Daytime (luminous cool silver overcast sky + crisp mountain mist!)
    return {
      bg: '#b6c3cc',
      fog: '#c1cdd5',
      fogD: 0.0135 + rain * 0.003,
      sun: '#e6eff6',
      sunI: 1.65 - rain * 0.22,
      pano: '#cfdbe3',
      hemiSky: '#dfeaf2',
      hemiGnd: '#3c4b39',
      hemiI: 1.24,
      extLantern: 2.4,
      headlight: 3.4,
      waterSky: '#bcc9d2',
    };
  }
  if (foggy || clouds >= 0.72) {
    // Overcast / Misty Mazandaran Daytime
    return {
      bg: '#c7d3d9',
      fog: '#d0dbe0',
      fogD: foggy ? 0.018 : 0.0115,
      sun: '#eef3f5',
      sunI: 1.95,
      pano: '#dde7eb',
      hemiSky: '#e4eef4',
      hemiGnd: '#3a4a34',
      hemiI: 1.16,
      extLantern: 1.2,
      headlight: 0.0,
      waterSky: '#cdd9df',
    };
  }
  // Clear / Partly Cloudy Sunny Mazandaran Daytime
  return {
    bg: '#bdd5e5',
    fog: '#cee0dc',
    fogD: 0.0082,
    sun: '#fff4d6',
    sunI: 2.52,
    pano: '#ffffff',
    hemiSky: '#e6f2ff',
    hemiGnd: '#3b4f2e',
    hemiI: 1.05,
    extLantern: 0.5,
    headlight: 0.0,
    waterSky: '#d4e8f5',
  };
}

function updateAtmosphere(p) {
  const t = getLiveAtmosphereTarget();
  const indoorBlend = smoothstep(0.88, 0.98, p);

  ATMO_TMP.bg.set(t.bg);
  ATMO_TMP.fog.set(t.fog);
  ATMO_TMP.sun.set(t.sun);
  ATMO_TMP.pano.set(t.pano);
  ATMO_TMP.hemiSky.set(t.hemiSky);
  ATMO_TMP.hemiGnd.set(t.hemiGnd);

  // Keep true Babol sky OUTSIDE (p <= 0.88) and ease fog density only once sheltered indoors!
  scene.background.copy(ATMO_TMP.bg);
  scene.fog.color.copy(ATMO_TMP.fog);
  scene.fog.density = THREE.MathUtils.lerp(t.fogD, 0.0022, indoorBlend);
  sunLight.color.copy(ATMO_TMP.sun);
  sunLight.intensity = THREE.MathUtils.lerp(t.sunI, Math.min(t.sunI, 0.55), indoorBlend);
  hemiLight.color.copy(ATMO_TMP.hemiSky);
  // Sync paddy stalks & drooping golden rice panicles with live Babol sky + PMREM-like night visibility floor!
  const isNightPhase = t.sunI < 1.1;
  const sunLum = isNightPhase ? 0.68 : Math.min(1.62, sunLight.intensity * 0.68);
  const ambLum = isNightPhase ? 0.52 : Math.min(1.20, hemiLight.intensity * 0.88);
  riceUniforms.uSunCol.value.copy(ATMO_TMP.sun).lerp(new THREE.Color('#ffeed0'), isNightPhase ? 0.50 : 0.12).multiplyScalar(sunLum);
  riceUniforms.uAmbCol.value.copy(ATMO_TMP.hemiSky).lerp(new THREE.Color('#bfd0e0'), isNightPhase ? 0.40 : 0.10).multiplyScalar(ambLum);
  hemiLight.groundColor.copy(ATMO_TMP.hemiGnd);
  hemiLight.intensity = THREE.MathUtils.lerp(t.hemiI, 0.72, indoorBlend);
  skyCylMat.color.copy(ATMO_TMP.pano);
  skyCapMat.color.copy(ATMO_TMP.bg);
  waterUniforms.uSkyColor.value.set(t.waterSky);
  for (const el of extLanternLights) el.intensity = t.extLantern;
  for (const sl of extSignLamps) sl.intensity = Math.max(1.5, Math.min(3.0, t.extLantern * 0.95));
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
      if (i >= activeFlakes) {
        sarr[idx + 1] = -99;
        continue;
      }
      const f = snowFlakes[i];
      f.y -= f.speed * (0.75 + snow * 0.35) * dt;
      f.x += (windDrift + Math.sin(nowT + f.sway) * 0.45) * dt;
      if (f.y < 0.05) {
        f.y = 10.2 + Math.random() * 2.5;
        const camZ = Math.max(-44, Math.min(10, camera.position.z));
        f.z = Math.min(14.5, Math.max(-50.75, camZ + (Math.random() - 0.65) * 32));
        f.x = camera.position.x + (Math.random() - 0.5) * 24;
      }
      sarr[idx + 0] = f.x;
      sarr[idx + 1] = f.y;
      sarr[idx + 2] = f.z;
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
    if (i >= activeDrops) {
      arr[idx + 1] = -99; arr[idx + 4] = -99;
      continue;
    }
    const d = rainDrops[i];
    d.y -= d.speed * (0.78 + rain * 0.35) * dt;
    d.x += windDrift * d.speed * dt * 0.25;
    if (d.y < 0.05) {
      d.y = 10.5 + Math.random() * 2.5;
      // Keep raindrops concentrated around active exterior camera zone, strictly OUTSIDE Hojreh (Z >= -50.75)!
      const camZ = Math.max(-44, Math.min(10, camera.position.z));
      d.z = Math.min(14.5, Math.max(-50.75, camZ + (Math.random() - 0.65) * 32));
      d.x = camera.position.x + (Math.random() - 0.5) * 24;
    }
    arr[idx + 0] = d.x;
    arr[idx + 1] = d.y;
    arr[idx + 2] = d.z;
    arr[idx + 3] = d.x - windDrift * d.len;
    arr[idx + 4] = d.y + d.len;
    arr[idx + 5] = d.z;
  }
  babolRain.geom.attributes.position.needsUpdate = true;
}

const _sheafMat = new THREE.Matrix4();
const _sheafScaleVec = new THREE.Vector3();

function updateStoryChoreography(p, time) {
  const plantP = smoothstep(0.01, 0.14, p);
  riceUniforms.uPlant.value = plantP;
  waterUniforms.uPlantProg.value = plantP;
  waterUniforms.uTime.value = time;
  riceUniforms.uTime.value = time;

  const growP = smoothstep(0.14, 0.30, p);
  riceUniforms.uGrow.value = growP;
  waterUniforms.uWaterAlpha.value = (1.0 - smoothstep(0.16, 0.28, p)) * 0.94;

  const harvP = smoothstep(0.30, 0.43, p);
  riceUniforms.uHarvest.value = harvP;
  let sheavesDirty = false;
  let sheafInstRef = null;
  for (const sh of harvestSheaves) {
    const s = Math.max(0.001, smoothstep(0.30 + sh.order * 0.05, 0.34 + sh.order * 0.05, p) * (sh.targetScale || 1.0));
    if (sh.inst) {
      if (Math.abs(s - sh.lastScale) > 0.0005) {
        _sheafScaleVec.setScalar(s);
        _sheafMat.compose(sh.pos, sh.quat, _sheafScaleVec);
        sh.inst.strawInst.setMatrixAt(sh.idx, _sheafMat);
        sh.inst.grainInst.setMatrixAt(sh.idx, _sheafMat);
        sh.lastScale = s;
        sheavesDirty = true;
        sheafInstRef = sh.inst;
      }
    } else if (sh.obj) {
      sh.obj.scale.setScalar(s);
    }
  }
  if (sheavesDirty && sheafInstRef) {
    sheafInstRef.strawInst.instanceMatrix.needsUpdate = true;
    sheafInstRef.grainInst.instanceMatrix.needsUpdate = true;
  }

  if (qualitySeal && manifest) {
    const sealAppear = smoothstep(0.47, 0.51, p);
    const sealStamp = smoothstep(0.51, 0.56, p);
    const target = manifest.pavilion_purchase.seal_target;
    qualitySeal.scale.setScalar(Math.max(0.001, sealAppear * 1.15));
    qualitySeal.position.set(target[0], target[1] + (1.0 - sealStamp) * 0.42, target[2] + (1.0 - sealStamp) * 0.55);
    qualitySeal.rotation.y = (1.0 - sealStamp) * 0.55;
  }

  if (pickupRoot && manifest) {
    const driveP = smoothstep(0.67, 0.81, p);
    const startP = manifest.pickup.start_pos;
    const endP = manifest.pickup.end_pos;
    const curX = THREE.MathUtils.lerp(startP[0], endP[0], smoothstep(0.60, 1.0, driveP));
    const curZ = THREE.MathUtils.lerp(startP[2], endP[2], driveP);
    const bob = driveP > 0.01 && driveP < 0.99 ? Math.sin(time * 18) * 0.012 : 0;
    pickupRoot.position.set(curX, bob, curZ);
    const steerYaw = Math.sin(driveP * Math.PI) * -0.06 + smoothstep(0.82, 1.0, driveP) * -0.14;
    pickupRoot.rotation.y = steerYaw;

    // Ground contact shadow moves right beneath the pickup!
    pickupShadow.position.set(curX, 0.04, curZ);
    pickupShadow.rotation.z = -steerYaw;

    const dist = Math.hypot(curX - startP[0], curZ - startP[2]);
    const wheelRot = -dist / manifest.pickup.wheel_radius;
    for (const w of pickupWheels) w.rotation.x = wheelRot;

    const hlOn = smoothstep(0.65, 0.69, p) * (1.0 - smoothstep(0.88, 0.94, p));
    const hlMax = getLiveAtmosphereTarget().headlight;
    truckHeadlight.intensity = hlOn * hlMax;
    truckHeadlight.position.set(curX, 1.15, curZ - 2.9);

    if (pickupTailgate) {
      const openFrac = smoothstep(0.57, 0.60, p) * (1.0 - smoothstep(0.655, 0.675, p));
      pickupTailgate.rotation.x = openFrac * Math.PI * 0.48;
      // Lift the rear waterproof canvas flap cleanly upward during loading, then lash shut during drive & parking!
      if (pickupTarpRearFlap) {
        pickupTarpRearFlap.rotation.x = -openFrac * 1.48;
      }
    }

    loadingSacks.forEach((ls, idx) => {
      const tStart = 0.595 + idx * 0.009;
      const tEnd = tStart + 0.025;
      const u = smoothstep(tStart, tEnd, p);
      if (u >= 0.999) {
        if (!ls.attached) {
          pickupRoot.add(ls.obj);
          ls.obj.position.copy(ls.bedLocal);
          ls.obj.rotation.set(0, 0.12 * (idx % 2 === 0 ? 1 : -1), 0);
          ls.attached = true;
        }
      } else {
        if (ls.attached) {
          scene.add(ls.obj);
          ls.attached = false;
        }
        const worldBed = ls.bedLocal.clone().applyMatrix4(pickupRoot.matrixWorld);
        const arcH = pickupTarpGroup && pickupTarpGroup.visible ? 0.36 : 1.15;
        ls.obj.position.lerpVectors(ls.dockPos, worldBed, u);
        ls.obj.position.y += Math.sin(u * Math.PI) * arcH;
      }
    });
  }

  const doorOpen = smoothstep(0.87, 0.94, p);
  if (doorLeafL) doorLeafL.rotation.y =  doorOpen * 1.44;
  if (doorLeafR) doorLeafR.rotation.y = -doorOpen * 1.44;

  let chIdx = 0;
  for (let i = 0; i < CHAPTERS.length; i++) {
    if (p >= CHAPTERS[i].t0 && p < CHAPTERS[i].t1) { chIdx = i; break; }
  }
  if (chIdx !== lastChapterIdx) {
    lastChapterIdx = chIdx;
    railDots.forEach((d, idx) => d.classList.toggle('is-active', idx === chIdx));
  }
  if (scrollPrompt) {
    scrollPrompt.classList.toggle('is-hidden', p >= 0.035);
  }

  const shouldBeInteractive = p >= 0.97;
  if (shouldBeInteractive !== inShopInteractive) {
    inShopInteractive = shouldBeInteractive;
    controls.enabled = inShopInteractive;
    shopDock.classList.toggle('is-hidden', !inShopInteractive);
    shopGuide.classList.toggle('is-hidden', !inShopInteractive || activeProductIdx >= 0);
    sackPinsLayer.classList.toggle('is-hidden', !inShopInteractive);
    btnSkipShop.classList.toggle('is-hidden', inShopInteractive);
    btnCatalog.classList.toggle('is-hidden', !inShopInteractive);
    btnReplay.classList.toggle('is-hidden', !inShopInteractive);
    chapterRail.style.opacity = inShopInteractive ? '0.32' : '1';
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
// 9. SCROLL, STATION GLIDE, SMART ZOOM-OUT & QA HOOKS
// ============================================================================
function getScrollFraction() {
  const maxY = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  return clamp01(window.scrollY / maxY);
}

window.addEventListener('scroll', () => {
  scrollTarget = getScrollFraction();
  if (scrollTarget < 0.95) manualCamGoal = null;
}, { passive: true });

function scrollToFraction(frac, instant = false) {
  wheelTargetY = null;
  const maxY = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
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
      // Balanced portrait framing: sacks & flat-sack pallet sit crisp in middle-upper golden zone (zero empty rug wasteland!)
      pos.set(2.95, 1.56, -55.85);
      tgt.set(-2.10, 0.92, -55.85);
    } else if (camKey === 'CAM_COUNTER') {
      pos.set(0.15, 1.66, -55.60);
      tgt.set(0.08, 1.05, -59.05);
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

// Per-station safe orbit angle & zoom bounds so interior rotation feels calm & effortless and NEVER hits walls or doors!
// Arrow keys inside the shop cycle STRICTLY among the 4 INDOOR stations (never accidentally exiting outside to storefront!)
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
      controls.minAzimuthAngle = -Math.PI * 0.24;
      controls.maxAzimuthAngle =  Math.PI * 0.24;
      controls.minPolarAngle = Math.PI * 0.33;
      controls.maxPolarAngle = Math.PI * 0.52;
      controls.minDistance = 3.8;
      controls.maxDistance = 8.4;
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

// Calibrated, Calm Wheel Pacing across the 7-Chapter Journey + Smart Zoom-Out inside Hojreh!
let wheelTargetY = null;
window.addEventListener('wheel', (e) => {
  if (!catalogModal.classList.contains('is-hidden')) return;
  if (e.target && e.target.closest && e.target.closest('.drawer, .frame-modal')) return;
  if (inShopInteractive) {
    // Inside Hojreh: NEVER let stray wheel scrolls (e.g. over sack pins or dock) yank the user back outside!
    if (activeProductIdx >= 0 && e.deltaY > 24 && performance.now() > userZoomedOutCooldown) {
      e.preventDefault();
      userZoomedOutCooldown = performance.now() + 650;
      goToStation('CAM_SACKS');
    } else if (e.target !== canvas) {
      e.preventDefault();
    }
    return;
  }
  // During 7-chapter journey: scrolling wheel FORWARD (deltaY < 0) moves FORWARD into the 3D scene!
  if (Math.abs(e.deltaY) > 0) {
    e.preventDefault();
    const maxY = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const step = Math.max(-125, Math.min(125, -e.deltaY * 0.48));
    if (wheelTargetY === null || Math.abs(wheelTargetY - window.scrollY) > 260) {
      wheelTargetY = window.scrollY;
    }
    wheelTargetY = Math.max(0, Math.min(maxY, wheelTargetY + step));
    window.scrollTo({ top: Math.round(wheelTargetY), behavior: 'auto' });
    scrollTarget = clamp01(wheelTargetY / maxY);
  }
}, { passive: false });

// Complete Arrow-Key Navigation (Journey Forward/Backward + Hojreh Stations + Rice Varieties!)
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

  // 1) Inside Hojreh Interactive Mode
  if (inShopInteractive) {
    if (e.key === 'Escape') {
      if (activeProductIdx >= 0) goToStation('CAM_SACKS');
      else closeAllDrawers(false);
      return;
    }
    if (activeProductIdx >= 0) {
      // Visual screen order of the 5 sacks from LEFT to RIGHT is 0 -> 1 -> 2 -> 3 -> 4!
      // So ArrowRight moves visually RIGHT (+1) and ArrowLeft moves visually LEFT (-1)!
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        openProductDrawer((activeProductIdx + dir + 5) % 5);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        goToStation('CAM_SACKS');
      }
      return;
    }
    // Exploring inside Hojreh: ArrowRight moves visually RIGHT, ArrowLeft moves visually LEFT strictly among INDOOR stations!
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const curIdx = INDOOR_STATION_ORDER.indexOf(activeCamStation);
      const baseIdx = curIdx >= 0 ? curIdx : 1; // if user clicked CAM_STOREFRONT manually, bring cleanly inside to CAM_SACKS
      const delta = e.key === 'ArrowLeft' ? 1 : -1; // RTL dock: index 0 (نمای کل) is rightmost indoor, index 3 (میز و چرتکه) is leftmost
      const nextIdx = (baseIdx + delta + INDOOR_STATION_ORDER.length) % INDOOR_STATION_ORDER.length;
      goToStation(INDOOR_STATION_ORDER[nextIdx]);
      return;
    }
    // ArrowDown steps smoothly back toward the front interior overview (STAYS INSIDE the shop — NEVER exits outside!)
    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault();
      if (activeCamStation === 'CAM_COUNTER' || activeCamStation === 'CAM_GALLERY') {
        goToStation('CAM_SACKS');
      } else if (activeCamStation === 'CAM_SACKS') {
        goToStation('CAM_INTERIOR');
      }
      return;
    }
    // ArrowUp steps smoothly deeper inside the shop (NEVER exits outside!)
    if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      if (activeCamStation === 'CAM_STOREFRONT' || activeCamStation === 'CAM_OUTDOOR_STACK' || activeCamStation === 'CAM_INTERIOR') {
        goToStation('CAM_SACKS');
      } else if (activeCamStation === 'CAM_SACKS' || activeCamStation === 'CAM_GALLERY') {
        goToStation('CAM_COUNTER');
      }
      return;
    }
    return;
  }

  // 2) During the 7-Chapter 3D Walkthrough Journey:
  //    ArrowUp / ArrowRight = WALK FORWARD (into paddy -> road -> Hojreh!)
  //    ArrowDown / ArrowLeft = WALK BACKWARD (out of Hojreh -> road -> paddy!)
  if (['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'PageUp', 'PageDown'].includes(e.key)) {
    e.preventDefault();
    heldKeys.add(e.key);
    if (!e.repeat) {
      const forward = (e.key === 'ArrowUp' || e.key === 'ArrowRight' || e.key === 'PageUp');
      const tapStep = (e.key === 'PageUp' || e.key === 'PageDown') ? 0.14 : 0.032;
      const nextFrac = clamp01(scrollTarget + (forward ? tapStep : -tapStep));
      const maxY = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const nextTop = Math.round(nextFrac * maxY);
      wheelTargetY = nextTop;
      window.scrollTo({ top: nextTop, behavior: 'auto' });
      scrollTarget = nextFrac;
    }
  }
});

window.addEventListener('keyup', (e) => {
  heldKeys.delete(e.key);
});
window.addEventListener('blur', () => heldKeys.clear());

// Deterministic QA Verification Hooks
window.__KANDUJ_SET_SCROLL__ = (frac) => {
  manualCamGoal = null;
  scrollToFraction(frac, true);
  updateAtmosphere(scrollSmooth);
  updateStoryChoreography(scrollSmooth, 2.5);
  const p = new THREE.Vector3(), t = new THREE.Vector3();
  sampleCameraSpline(scrollSmooth, p, t);
  camera.position.copy(p);
  camera.lookAt(t);
  controls.target.copy(t);
  controls.update();
  updateBabolRain(0.03);
  updateSackPinsProjection();
  const opaqueCinema = drawOutdoorCyclesFrame(scrollSmooth, true);
  if (!opaqueCinema) renderer.render(scene, camera);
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
// 10. INTERACTIVE RAYCASTING, DRAWER, 3D PINS, ABACUS & ADVANCED CATALOG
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

function renderDrawerSlide() {
  if (activeProductIdx < 0) return;
  const photos = getProductPhotos(activeProductIdx);
  drawerImg.src = photos[activeSlideIdx % photos.length];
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
  drawerFullLink.style.display = 'none';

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

  // SMART SIMULTANEOUS RICE + LIVE FLAT-SACK CART STACK FRAMING!
  // Keeps BOTH the selected open rice sack (with neighbors) AND the live flat-lying cart order pallet
  // clearly visible at the exact same time while adding/removing bags!
  const slot = manifest.hero_sack_slots[idx % 5];
  const palletZ = manifest.indoor_pallet_center ? manifest.indoor_pallet_center[2] : -57.76;
  if (isMobileView()) {
    // Center the SELECTED rice sack directly in the upper half above the compact bottom-sheet drawer!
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
    // Offset target slightly left (+Z) to leave clean 27% space for the left frosted drawer!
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

// ---- REAL BIDIRECTIONAL LIVE CART SYNC WITH VANSALES (`localStorage['vs-cart']`) ----
function readVsCartIntoState() {
  cartQty.clear();
  cartOrderQueue = [];
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(VS_CART_KEY) || '{}') || {};
  } catch {
    saved = {};
  }
  products.forEach((p, idx) => {
    const line = saved[String(p.id)];
    const n = Math.max(0, Math.min(30, Number(line?.n || 0)));
    if (n > 0) {
      cartQty.set(idx, n);
      for (let i = 0; i < n; i++) cartOrderQueue.push(idx);
    }
  });
}

function writeVsCart() {
  let lines = {};
  try {
    lines = JSON.parse(localStorage.getItem(VS_CART_KEY) || '{}') || {};
  } catch {
    lines = {};
  }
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
  try {
    localStorage.setItem(VS_CART_KEY, JSON.stringify(lines));
  } catch {}
}

window.addEventListener('storage', (e) => {
  if (e.key === VS_CART_KEY) {
    readVsCartIntoState();
    updateCartUI(false);
    renderDrawerQty();
    renderCatalogGrid();
  }
});

// ---- LIVE 3D COLOR-CODED ORDER SACK STACKING (1..10 INDOOR PALLET, 11..34 OUTDOOR PALLET!) ----
function syncOrderSacks3D() {
  if (!manifest || !closedVarTemplates.length) return;
  const inSlots = manifest.indoor_order_slots || [];
  const outSlots = manifest.outdoor_order_slots || [];
  const maxVisual = inSlots.length + outSlots.length;
  const desired = cartOrderQueue.slice(0, maxVisual);

  // Check if existing pool already matches prefix to preserve settled sacks and animate ONLY newly added ones!
  let matchLen = 0;
  while (matchLen < orderSackPool.length && matchLen < desired.length && orderSackPool[matchLen].varIdx === desired[matchLen]) {
    matchLen++;
  }
  // Remove divergent tail meshes cleanly
  while (orderSackPool.length > matchLen) {
    const popped = orderSackPool.pop();
    orderSackGroup.remove(popped.obj);
  }
  // Spawn newly added sacks matching that exact rice variety's burlap color, ribbon & Persian label!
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

  // Silently sync physical 3D flat sacks (1..10 right beside rice varieties, 11+ organically outside — zero nagging UI!)
  syncOrderSacks3D();

  // Sync live bag-count micro-badges onto 3D floating pins & mobile quick-select bar!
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

// ---- SCALABLE ADVANCED CATALOG MODAL ("خرید پیشرفته و همهٔ برنج‌ها") ----
function openCatalogModal() {
  renderCatalogGrid();
  catalogModal.classList.remove('is-hidden');
  controls.enabled = false;
}
function closeCatalogModal() {
  catalogModal.classList.add('is-hidden');
  controls.enabled = inShopInteractive;
}
function renderCatalogGrid() {
  // Hide search/filter bar automatically when catalog has <= 6 varieties (re-enables cleanly if expanded later!)
  const showControls = products.length > 6;
  if (catalogControlsEl) catalogControlsEl.classList.toggle('is-hidden', !showControls);

  const q = showControls ? catalogQuery.trim() : '';
  let list = products.map((p, idx) => ({ p, idx }));
  if (showControls && catalogFilter !== 'all') {
    list = list.filter(({ p }) => p.category === catalogFilter);
  }
  if (q) {
    list = list.filter(({ p }) => `${p.name} ${p.region || ''} ${p.aroma || ''} ${p.texture || ''} ${p.note || ''}`.includes(q));
  }
  if (showControls && catalogOrder === 'price-asc') list.sort((a, b) => a.p.price_rials - b.p.price_rials);
  else if (showControls && catalogOrder === 'price-desc') list.sort((a, b) => b.p.price_rials - a.p.price_rials);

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
        <button class="cat-toggle-grain" type="button">نمای نزدیک دانه</button>
      </div>
      <div class="cat-card-body">
        <div class="cat-card-meta">${p.region || 'برداشت مستقیم شمال'}</div>
        <h3>${cleanName(p)}</h3>
        <div class="cat-card-tags">
          <span>${p.aroma || 'عطر اصیل'}</span>
          <span>${p.elongation || 'ری عالی'}</span>
          <span>${p.texture || 'یکدست'}</span>
        </div>
        <div class="cat-card-foot">
          <strong>${faNum(p.price_rials)} ریال</strong>
          <div class="cat-card-btns">
            ${idx < 5 ? '<button class="cat-3d-btn" type="button">دیدن روی میز ۳D</button>' : ''}
            <button class="cat-add-btn" type="button">${inBag > 0 ? `+ سبد (${faNum(inBag)})` : 'افزودن به سبد'}</button>
          </div>
        </div>
      </div>
    `;
    const imgEl = card.querySelector('img');
    const toggleBtn = card.querySelector('.cat-toggle-grain');
    let showingGrain = false;
    toggleBtn.addEventListener('click', () => {
      showingGrain = !showingGrain;
      imgEl.src = showingGrain ? photos[1] : photos[0];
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
    card.querySelector('.cat-add-btn').addEventListener('click', () => adjustCart(idx, 1));
    catalogGrid.appendChild(card);
  }
}

// Project 3D sack tops to crisp clickable HTML pins (zero noisy pallet/overflow callouts!)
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

// Button listeners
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
catalogSearch.addEventListener('input', (e) => { catalogQuery = e.target.value; renderCatalogGrid(); });
catalogSort.addEventListener('change', (e) => { catalogOrder = e.target.value; renderCatalogGrid(); });
catalogFilters.forEach((btn) => {
  btn.addEventListener('click', () => {
    catalogFilter = btn.dataset.filter;
    catalogFilters.forEach((b) => b.classList.toggle('is-on', b === btn));
    renderCatalogGrid();
  });
});

// Mobile & Tablet Touch Swipe Gestures (horizontal swipe switches rice varieties; swipe-down closes drawer!)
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

// Pointer raycast hover & click inside the 3D Hojreh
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
      // Don't double-clutter with hover tooltip when floating sack pins are already visible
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
    else if (target.kind === 'counter') openCartDrawer();
    else if (target.kind === 'outdoor_pallet') openCartDrawer();
  }
});

// ============================================================================
// 11. MAIN 60 FPS RENDER LOOP
// ============================================================================
const clock = new THREE.Clock();
const camPosTmp = new THREE.Vector3();
const camTgtTmp = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  // Continuous smooth arrow-key gliding during the 7-chapter 3D journey:
  // ArrowUp / ArrowRight = WALK FORWARD (+), ArrowDown / ArrowLeft = WALK BACKWARD (-)
  if (!inShopInteractive && heldKeys.size > 0 && catalogModal.classList.contains('is-hidden')) {
    const goFwd = heldKeys.has('ArrowUp') || heldKeys.has('ArrowRight') || heldKeys.has('PageUp');
    const goBack = heldKeys.has('ArrowDown') || heldKeys.has('ArrowLeft') || heldKeys.has('PageDown');
    const dir = (goFwd ? 1 : 0) - (goBack ? 1 : 0);
    if (dir !== 0) {
      const nextFrac = clamp01(scrollTarget + dir * dt * 0.085);
      const maxY = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const nextTop = Math.round(nextFrac * maxY);
      wheelTargetY = nextTop;
      window.scrollTo({ top: nextTop, behavior: 'auto' });
      scrollTarget = nextFrac;
    }
  }

  // Silky Steadicam scroll inertia (calm, controlled pacing — never jumpy!)
  scrollSmooth = THREE.MathUtils.lerp(scrollSmooth, scrollTarget, Math.min(1, dt * 4.0));
  updateAtmosphere(scrollSmooth);
  updateStoryChoreography(scrollSmooth, elapsed);
  updateBabolRain(dt);

  // Follow camera along exterior world with razor-sharp real-time directional sun shadows!
  const sunFocusZ = Math.max(-50, Math.min(8, camera.position.z - 6));
  sunLight.target.position.set(0, 0, sunFocusZ);
  sunLight.position.set(16, 18, sunFocusZ + 12);

  // Subtle living breeze sway on true 3D instanced Northern Iranian trees (4 draw calls total!)
  for (const grp of instancedTreeGroups) {
    const { barkInst, leafInst, entries } = grp;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const swayZ = Math.sin(elapsed * 0.72 + e.phase) * 0.011;
      const swayX = Math.cos(elapsed * 0.56 + e.phase * 1.3) * 0.006;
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

  // Smooth organic drop-in settling animation for newly stacked 3D cart sacks!
  for (const item of orderSackPool) {
    if (Math.abs(item.obj.position.y - item.targetY) > 0.002) {
      item.obj.position.y = THREE.MathUtils.lerp(item.obj.position.y, item.targetY, Math.min(1, dt * 11));
    }
  }

  motes.position.y = Math.sin(elapsed * 0.45) * 0.15;
  motes.position.x = Math.cos(elapsed * 0.30) * 0.25;

  // Gentle scoop lift on hovered or active burlap sack
  heroScoops.forEach((sc, idx) => {
    if (!sc) return;
    const lifted = (idx === hoveredSackIdx || idx === activeProductIdx) ? 1 : 0;
    sc.position.y = THREE.MathUtils.lerp(sc.position.y, sc.userData.baseY + lifted * 0.065, Math.min(1, dt * 8));
    sc.rotation.x = THREE.MathUtils.lerp(sc.rotation.x, sc.userData.baseRotX - lifted * 0.24, Math.min(1, dt * 8));
  });

  // Live Interactive 25-Bead Abacus Sync (counts up to 5 beads per variety row)
  for (let r = 0; r < 5; r++) {
    const activeCount = Math.min(5, cartQty.get(r) || 0);
    for (let c = 0; c < 5; c++) {
      const bead = abacusBeads[r][c];
      if (!bead) continue;
      const isCounted = c < activeCount;
      const targetX = isCounted ? (-0.175 + c * 0.038) : bead.userData.baseX;
      bead.position.x = THREE.MathUtils.lerp(bead.position.x, targetX, Math.min(1, dt * 7.5));
    }
  }

  if (!inShopInteractive) {
    sampleCameraSpline(scrollSmooth, camPosTmp, camTgtTmp);
    camera.position.lerp(camPosTmp, Math.min(1, dt * 5.8));
    controls.target.lerp(camTgtTmp, Math.min(1, dt * 5.8));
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

    // Strict Architectural Collision Bounds so camera NEVER clips through walls, doors, windows, ceiling, or sacks!
    const isExteriorStation = (activeCamStation === 'CAM_STOREFRONT' || activeCamStation === 'CAM_OUTDOOR_STACK');
    if (isExteriorStation) {
      camera.position.x = Math.max(-4.5, Math.min(4.5, camera.position.x));
      camera.position.y = Math.max(1.05, Math.min(4.1, camera.position.y));
      camera.position.z = Math.max(-49.2, Math.min(-40.8, camera.position.z));
    } else {
      camera.position.x = Math.max(-1.55, Math.min(2.82, camera.position.x));
      camera.position.y = Math.max(1.05, Math.min(3.02, camera.position.y));
      camera.position.z = Math.max(-58.35, Math.min(-52.10, camera.position.z));
    }

    // Auto-return to full 5-sack overview if user zooms/pinches out significantly past the focused framing!
    if (activeProductIdx >= 0 && !manualCamGoal && camera.position.distanceTo(controls.target) > focusedCamDist + 1.25) {
      goToStation('CAM_SACKS');
    }
    updateSackPinsProjection();
  }

  const opaqueCinema = drawOutdoorCyclesFrame(scrollSmooth);
  if (!opaqueCinema) {
    renderer.render(scene, camera);
  }
}

window.addEventListener('resize', () => {
  resizeCinemaCanvas();
  drawOutdoorCyclesFrame(scrollSmooth, true);
  camera.fov = getResponsiveFov();
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

initWorld().catch((err) => {
  console.error(err);
  loaderStatus.textContent = 'خطا در بارگذاری صحنهٔ سه‌بعدی: ' + err.message;
});
animate();
