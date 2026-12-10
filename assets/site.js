// The shop front (/): a calm, lush 2-act northern Gilan flagship.
// Act 1 («شالیزار»): full-bleed living northern paddy cinema.
// Progressive velvety cross-dissolve (2.25s) into Act 2 («برنج‌ها»):
// unbroken panoramic WebGL Gilan paddy (hero/00-1.webp with feathered flooded
// water shimmer & morning dew motes) + equal-sized circular porcelain bowls
// (5 in a crisp level row -> symmetrical 3-over-2 grid when a rice is selected)
// + 100% viewport-adaptive bright frosted white glass left drawer with
// overlay-free full-width swipeable photo gallery & centered pagination dots.

import { content as C } from './content.js';
import { cartLines, notifyButton, onCartChange, openCart, stepper } from './cart.js';
import { packLine } from './product-view.js';
import { sessionToken } from './account.js';
import { faDigits, h, money } from './dom.js';
import { paddy } from './paddy.js';
import { bar, tabbar } from './frame.js';

const root = /** @type {HTMLElement} */ (document.getElementById('site'));
document.title = C.brand;
document.body.classList.add('front', 'is-home');

const isStill = (/** @type {string} */ src) => !src.toLowerCase().endsWith('.mp4');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const isDesktop = () => window.innerWidth >= 900;
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));
const smootherstep = (/** @type {number} */ t) => t * t * t * (t * (t * 6 - 15) + 10);

const STILL_MS = 6500;
const DISSOLVE = 960;
const DISSOLVE_MS = 2250;
const easeInOutSine = (/** @type {number} */ t) => -(Math.cos(Math.PI * t) - 1) / 2;
const PLATTER_SRC = '../assets/media/hero/00-5.webp';
const PADDY_PAN_SRC = '../assets/media/hero/00-1.webp';

/**
 * Rich editorial tasting notes & atmospheric camera offsets for known Kanduj varieties.
 * Any newly added backend product falls back gracefully to API fields.
 * @type {Record<string, { origin: string, short: string, tag: string, aroma: string, length: string, soft: string, cook: string, desc: string, pan: number, tint: [number, number, number] }>}
 */
const RICE_PROFILES = {
  'p-rice': {
    origin: 'فریدونکنار · کشت اول',
    short: 'طارم هاشمی',
    tag: 'عطر اصیل · چلو مجلسی',
    aroma: 'تند و اصیل',
    length: '۲٫۲× ری',
    soft: 'مجلسی و نرم',
    cook: 'چلو آبکش و کته مجلسی',
    desc: 'دانهٔ استخوانی و خوش‌تراش؛ در آب جوش قد می‌کشد و عطر شالیزار بامداد را به سفره می‌آورد.',
    pan: -0.022,
    tint: [1.01, 1.05, 1.01],
  },
  'p-rice-sadri': {
    origin: 'آستانه اشرفیه · گیلان',
    short: 'صدری دم‌سیاه',
    tag: 'ممتاز مهمانی · ۲٫۳× ری',
    aroma: 'ممتاز گیلان',
    length: '۲٫۳× ری',
    soft: 'ابریشمی',
    cook: 'چلو مجلسیِ مهمانی',
    desc: 'نگین شالیزارهای گیلان؛ بلندترین قدکشیدن و لطیف‌ترین بافت برای سفره‌های ماندگار.',
    pan: -0.011,
    tint: [0.97, 1.06, 1.04],
  },
  'p-rice-anbarbu': {
    origin: 'خوزستان · برداشت تازه',
    short: 'عنبربو',
    tag: 'طبع گرم · کته و دمی',
    aroma: 'گرم و دلنشین',
    length: 'دانه کوتاه',
    soft: 'سبک و نرم',
    cook: 'کته و دمیِ روزمره',
    desc: 'دانهٔ کوتاهِ پرعطر با طبع گرم و هضم سبک؛ بی‌زحمت دم می‌کشد و همراه کتهٔ خانه است.',
    pan: 0.0,
    tint: [1.06, 1.04, 0.95],
  },
  'p-rice-khoshpokht': {
    origin: 'مازندران · سورت لیزری',
    short: 'خوش‌پخت',
    tag: 'روزمره · مقاوم به شفته',
    aroma: 'ملایم و تمیز',
    length: 'خوش‌قد',
    soft: 'ضد شفتگی',
    cook: 'پخت آسان و روزمره',
    desc: 'مقاوم در برابر شفته‌شدن؛ سورت لیزری، خوش‌قد و به‌صرفه برای پخت هرروزهٔ خانواده.',
    pan: 0.012,
    tint: [1.02, 1.05, 0.99],
  },
  'p-rice-hashemi-ekstra': {
    origin: 'رشت · الک‌شده و بوجاری',
    short: 'هاشمی درجه‌یک',
    tag: 'الک‌شده · یکدستِ رشت',
    aroma: 'ماندگار و شفاف',
    length: '۲٫۲× ری',
    soft: 'صفر نیم‌دانه',
    cook: 'چلو مجلسی و کته',
    desc: 'گلچینِ الک‌شده از مزارع رشت؛ کاملاً یکدست، سفیدِ شیری و بی‌نقص از دیگ تا دیس.',
    pan: 0.024,
    tint: [0.99, 1.06, 1.02],
  },
};

/** @param {any} product @param {number} index */
function profileOf(product, index) {
  const known = RICE_PROFILES[String(product.id)];
  if (known) return known;
  const fallbackShort = String(product.name || '').replace(/^برنج\s+/, '').trim() || String(product.name || '');
  const origin = product.subcategory_name || product.category_name || 'شمال ایران · برداشت تازه';
  return {
    origin,
    short: fallbackShort,
    tag: packLine(product) || origin,
    aroma: 'طبیعی و اصیل',
    length: 'خوش‌قد',
    soft: 'یکدست و نرم',
    cook: 'چلو و کته',
    desc: (typeof product.description === 'string' && product.description.trim()) || C.home.noteFallback,
    pan: (index - 2) * 0.011,
    tint: /** @type {[number, number, number]} */ ([1.01, 1.05, 1.01]),
  };
}

/** @param {any} product */
function bagPriceOf(product) {
  if (typeof product.list_price !== 'number') return null;
  const packed = Boolean(product.pack_unit && product.pack_content_milli);
  const unitPrice =
    typeof product.festival_price === 'number' && product.festival_price < product.list_price
      ? product.festival_price
      : product.list_price;
  const bag = packed ? Math.round((unitPrice * product.pack_content_milli) / 1000) : unitPrice;
  const listBag = packed ? Math.round((product.list_price * product.pack_content_milli) / 1000) : product.list_price;
  const festive = typeof product.festival_price === 'number' && product.festival_price < product.list_price;
  return { bag, listBag, unitPrice, packed, festive };
}

/** @param {string} d */
function iconSvg(d) {
  const NS = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 14 14');
  s.setAttribute('width', '13');
  s.setAttribute('height', '13');
  s.setAttribute('fill', 'none');
  s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', '1.8');
  s.setAttribute('stroke-linecap', 'round');
  s.setAttribute('stroke-linejoin', 'round');
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', d);
  s.append(p);
  return s;
}

// --- Layer 0: Living Backdrop (Act 1 Hero + Seamless WebGL Panoramic Paddy) --
const heroMedia = h('div', { class: 'cinema-media' });
const panCanvas = /** @type {HTMLCanvasElement} */ (h('canvas', { class: 'paddy-pan-gl', id: 'paddy-pan-gl' }));
const panLayer = h('div', { class: 'paddy-pan-layer' }, panCanvas, h('div', { class: 'paddy-pan-mist' }));
const cinemaVignette = h('div', { class: 'cinema-vignette' });
const backdrop = h('div', { class: 'home-backdrop', 'aria-hidden': 'true' }, heroMedia, panLayer, cinemaVignette);

// --- WebGL Panoramic Gilan Paddy Engine (Pixel-locked to Act 1 00-1.webp) ---
/** @type {[number, number, number]} */
let tintTarget = [1.01, 1.05, 1.01];
/** @type {[number, number, number]} */
let tintCur = [1.01, 1.05, 1.01];
let actBlend = 0;
let glStarted = false;

function initPanoramicPaddy() {
  if (glStarted) return;
  glStarted = true;
  const img = new Image();
  img.decoding = 'async';
  img.src = PADDY_PAN_SRC;

  const setFallback = () => {
    panCanvas.classList.add('is-fallback');
  };

  img.onerror = setFallback;
  img.onload = () => {
    const gl = panCanvas.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'high-performance' });
    if (!gl) {
      setFallback();
      return;
    }

    const vsSrc = `
      attribute vec2 a_pos;
      varying vec2 v_uv;
      void main() {
        v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;
    const fsSrc = `
      precision highp float;
      varying vec2 v_uv;
      uniform sampler2D u_tex;
      uniform vec2 u_res;
      uniform vec2 u_imgSize;
      uniform float u_time;
      uniform float u_act;
      uniform vec3 u_tint;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      vec3 sampleBokeh(vec2 uv, float r) {
        if (r <= 0.0001) return texture2D(u_tex, uv).rgb;
        vec3 c = texture2D(u_tex, uv).rgb * 0.44;
        c += texture2D(u_tex, uv + vec2( r,  r * 0.7)).rgb * 0.14;
        c += texture2D(u_tex, uv + vec2(-r,  r * 0.7)).rgb * 0.14;
        c += texture2D(u_tex, uv + vec2( r, -r * 0.7)).rgb * 0.14;
        c += texture2D(u_tex, uv + vec2(-r, -r * 0.7)).rgb * 0.14;
        return c;
      }

      void main() {
        // Exact CSS object-fit: cover UV (0.0px shift vs Act 1 hero/00-1.webp!)
        float winAsp = u_res.x / max(1.0, u_res.y);
        float imgAsp = u_imgSize.x / max(1.0, u_imgSize.y);
        vec2 scale = winAsp > imgAsp ? vec2(1.0, imgAsp / winAsp) : vec2(winAsp / imgAsp, 1.0);
        vec2 uv = (v_uv - 0.5) * scale + 0.5;

        // Smoothly awaken subtle water shimmer & foliage breeze as Act 2 settles (zero position jump!)
        float fx = clamp(u_act, 0.0, 1.0);
        float waterMask = smoothstep(0.55, 0.73, uv.y) * fx;
        float w1 = sin(uv.y * 92.0 - u_time * 1.45 + uv.x * 11.0) * 0.0013;
        float w2 = cos(uv.x * 38.0 + u_time * 0.95 - uv.y * 24.0) * 0.0009;
        vec2 waterDisp = vec2(w1, w2) * waterMask;

        float breezeMask = smoothstep(0.32, 0.48, uv.y) * smoothstep(0.68, 0.52, uv.y) * fx;
        float breeze = sin(uv.x * 14.0 - u_time * 1.15) * 0.0010 * breezeMask;

        vec2 sampleUv = clamp(uv + waterDisp + vec2(breeze, 0.0), 0.001, 0.999);

        float dof = mix(0.0020, 0.0008, smoothstep(0.18, 0.76, v_uv.y)) * fx;
        vec3 col = sampleBokeh(sampleUv, dof);

        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(col, mix(vec3(luma), col, 1.22) * u_tint, fx);

        float sparkle = smoothstep(0.0011, 0.0021, abs(w1 + w2)) * waterMask;
        col += vec3(0.98, 0.96, 0.86) * sparkle * 0.09;

        float motes = 0.0;
        for (int k = 0; k < 2; k++) {
          float fk = float(k);
          vec2 grid = vec2(v_uv.x * winAsp * (6.5 + fk * 3.5) - u_time * (0.11 + fk * 0.05),
                           v_uv.y * (4.2 + fk * 2.2) + sin(u_time * 0.45 + v_uv.x * 5.0) * 0.15);
          vec2 id = floor(grid);
          vec2 f = fract(grid) - 0.5;
          float rnd = hash21(id + fk * 17.1);
          if (rnd > 0.78) {
            vec2 off = vec2(hash21(id + 2.3) - 0.5, hash21(id + 8.9) - 0.5) * 0.52;
            float d = length(f - off);
            float pulse = 0.45 + 0.55 * sin(u_time * 1.6 + rnd * 22.0);
            motes += smoothstep(0.05, 0.007, d) * pulse * 0.22;
          }
        }
        col += vec3(1.0, 0.97, 0.85) * motes * fx;

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    /** @param {number} type @param {string} src */
    const compile = (type, src) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
      return shader;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) {
      setFallback();
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFallback();
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uImg = gl.getUniformLocation(prog, 'u_imgSize');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uAct = gl.getUniformLocation(prog, 'u_act');
    const uTint = gl.getUniformLocation(prog, 'u_tint');
    gl.uniform2f(uImg, img.naturalWidth, img.naturalHeight);

    const resizeGl = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      panCanvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
      panCanvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
      gl.viewport(0, 0, panCanvas.width, panCanvas.height);
      gl.uniform2f(uRes, panCanvas.width, panCanvas.height);
    };
    window.addEventListener('resize', resizeGl, { passive: true });
    resizeGl();

    const t0 = performance.now();
    /** @param {number} now */
    const drawGl = (now) => {
      if (!document.hidden && (actBlend > 0.001 || !isDesktop())) {
        for (let c = 0; c < 3; c++) tintCur[c] += (tintTarget[c] - tintCur[c]) * 0.05;
        gl.uniform1f(uTime, calm.matches ? 0 : (now - t0) / 1000);
        gl.uniform1f(uAct, isDesktop() ? actBlend : 1.0);
        gl.uniform3f(uTint, tintCur[0], tintCur[1], tintCur[2]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      requestAnimationFrame(drawGl);
    };
    requestAnimationFrame(drawGl);
  };
}

// --- Act 1: Cinematic Hero ---------------------------------------------------
const sceneTitle = h('span', { class: 'scene-title' }, C.home.sceneTitles[0] ?? '');
const sceneDots = h('div', { class: 'scene-dots' });
const heroCopy = h(
  'div',
  { class: 'hero-copy' },
  h('span', { class: 'home-eyebrow' }, C.home.eyebrow),
  h('h1', null, C.hero.title),
  h('p', null, C.home.lead),
  h('button', { type: 'button', class: 'btn-classic-gold', onclick: () => goToAct(1) }, C.home.enterLookbook),
);
const turnCue = h(
  'button',
  { type: 'button', class: 'turn-cue', 'aria-label': C.home.enterLookbook, onclick: () => goToAct(1) },
  h('span', null, C.home.turnCue),
  h('b', { 'aria-hidden': 'true' }, '←'),
);
const actHero = h(
  'section',
  { class: 'act-hero', id: 'top' },
  h('div', { class: 'hero-inner' }, heroCopy, h('div', { class: 'scene-meta' }, sceneTitle, sceneDots)),
  turnCue,
);

// --- Act 2: Equal-Sized Circular Bowls on Living Paddy + Bright Glass Drawer -
const bowlsStage = h('div', { class: 'hz-bowls', role: 'listbox', 'aria-label': C.nav.catalogue });
const bowlsWrap = h('div', { class: 'hz-bowls-wrap' }, bowlsStage);
const stageHint = h('span', { class: 'hz-chip hz-hint' }, 'روی هر برنج بزنید تا تصاویر و مشخصات در سمت چپ باز شود');
const bottomBar = h(
  'footer',
  { class: 'hz-bottom-bar' },
  h('button', { type: 'button', class: 'hz-chip hz-back', onclick: () => goToAct(0) }, C.home.backToPaddy),
  stageHint,
  h('span', { class: 'hz-chip' }, 'ارسال با پست و باربری · سراسر ایران'),
);

const paddyArea = h('div', { class: 'hz-paddy-area' }, bowlsWrap, bottomBar);
const drawerScrim = h('div', { class: 'hz-scrim', 'aria-hidden': 'true' });
const specDrawer = h('aside', { class: 'hz-drawer', 'aria-label': C.nav.catalogue, 'aria-hidden': 'true' });
const actShop = h('section', { class: 'act-shop', id: 'catalogue' }, paddyArea);

const top = bar(false, { home: true, onAct: (act) => goToAct(act) });
const viewport = h('main', { class: 'home-viewport' }, actHero, actShop);
root.replaceChildren(top, backdrop, viewport, drawerScrim, specDrawer, tabbar('top'));

// --- Auto-Completing Cinema Dissolve Engine (2.25s) --------------------------
let pos = 0;
let target = 0;
let currentAct = 0;
let edgeHoldAt = 0;
/** @type {{ from: number, to: number, start: number, duration: number, targetAct: number } | null} */
let anim = null;
/** @type {HTMLElement[]} */
let bowlEls = [];
let lastTick = 0;

/** @param {number} actIdx @param {boolean} [instant] */
function goToAct(actIdx, instant = false) {
  if (actIdx === 0 && activeIdx !== null) closeDrawer();
  if (!isDesktop()) {
    const el = actIdx === 0 ? actHero : actShop;
    el.scrollIntoView({ behavior: instant || calm.matches ? 'auto' : 'smooth', block: 'start' });
    return;
  }
  const dest = actIdx === 0 ? 0 : DISSOLVE;
  currentAct = actIdx;
  edgeHoldAt = 0;
  if (instant || calm.matches || Math.abs(dest - pos) < 1) {
    anim = null;
    pos = dest;
    target = dest;
    applyFrame();
    return;
  }
  target = dest;
  anim = { from: pos, to: dest, start: performance.now(), duration: DISSOLVE_MS, targetAct: actIdx };
}

function applyFrame() {
  const pRaw = clamp(pos / DISSOLVE, 0, 1);
  const bgP = smootherstep(clamp(pRaw / 0.88, 0, 1));

  // 1. Pixel-locked seamless transition: hero/00-1.webp stays at exact 1:1 cover framing!
  actBlend = bgP;
  panLayer.style.opacity = bgP.toFixed(3);
  cinemaVignette.style.opacity = (1 - bgP).toFixed(3);

  // 2. Act 1 Hero exhales gently
  const heroOp = 1 - smootherstep(clamp(pRaw / 0.42, 0, 1));
  const heroShift = (1 - heroOp) * 14;
  actHero.style.opacity = heroOp.toFixed(3);
  actHero.style.transform = `translate3d(0, ${(-heroShift).toFixed(2)}px, 0)`;
  actHero.style.pointerEvents = pRaw < 0.40 ? 'auto' : 'none';

  // 3. Act 2 equal-sized bowls & bottom bar emerge cleanly
  const settledAll = pRaw >= 0.96;
  for (let i = 0; i < bowlEls.length; i++) {
    const el = bowlEls[i];
    if (settledAll) {
      el.style.opacity = '1';
      el.style.transform = '';
    } else {
      const start = 0.46 + Math.min(i, 4) * 0.06;
      const cp = smootherstep(clamp((pRaw - start) / 0.28, 0, 1));
      el.style.opacity = cp.toFixed(3);
      el.style.transform = `translate3d(0, ${(16 * (1 - cp)).toFixed(2)}px, 0) scale(${(0.95 + 0.05 * cp).toFixed(4)})`;
    }
  }
  const footOp = smootherstep(clamp((pRaw - 0.62) / 0.30, 0, 1));
  bottomBar.style.opacity = footOp.toFixed(3);
  actShop.style.pointerEvents = pRaw > 0.60 ? 'auto' : 'none';

  // 4. Adaptive sunlit glass top bar & active act underline
  const settled = pRaw > 0.62;
  top.classList.toggle('is-settled', settled);
  const activeAct = pRaw >= 0.50 ? 1 : 0;
  for (const btn of document.querySelectorAll('.is-home-bar .nav-act[data-act]')) {
    btn.classList.toggle('is-on', Number(btn.getAttribute('data-act')) === activeAct);
  }
}

/** @param {number} now */
function tick(now) {
  if (isDesktop()) {
    const dt = lastTick ? Math.min(0.05, (now - lastTick) / 1000) : 0.016;
    lastTick = now;
    if (anim) {
      const t = clamp((now - anim.start) / anim.duration, 0, 1);
      pos = anim.from + (anim.to - anim.from) * easeInOutSine(t);
      if (t >= 1) {
        pos = anim.to;
        target = anim.to;
        currentAct = anim.targetAct;
        anim = null;
      }
    } else {
      const diff = target - pos;
      if (Math.abs(diff) > 0.2) {
        const rate = calm.matches ? 40 : 7.2;
        pos += diff * (1 - Math.exp(-rate * dt));
      } else {
        pos = target;
      }
    }
    applyFrame();
  } else {
    lastTick = now;
  }
  requestAnimationFrame(tick);
}

window.addEventListener(
  'wheel',
  (event) => {
    if (!isDesktop() || document.querySelector('dialog[open]')) return;
    // Allow internal drawer scroll if someone uses an ultra-short window
    if (/** @type {HTMLElement} */ (event.target).closest('.hz-drawer')) return;
    event.preventDefault();
    if (anim) return;
    const raw = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : -event.deltaX;
    if (currentAct === 0) {
      if (raw > 8) goToAct(1);
      return;
    }
    // Scrolling upward inside Act 2 (when drawer is closed) smoothly returns to Act 1 Hero
    if (activeIdx === null && raw < -12) {
      const now = performance.now();
      if (edgeHoldAt === 0) edgeHoldAt = now;
      else if (now - edgeHoldAt > 140) {
        edgeHoldAt = 0;
        goToAct(0);
      }
      return;
    }
    edgeHoldAt = 0;
  },
  { passive: false },
);

window.addEventListener('keydown', (event) => {
  if (document.querySelector('dialog[open]') || document.activeElement?.tagName === 'INPUT') return;
  if (event.key === 'Escape' && activeIdx !== null) {
    event.preventDefault();
    closeDrawer();
    return;
  }
  if (activeIdx !== null) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setSlide(slideIdx + 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setSlide(slideIdx - 1);
    }
    return;
  }
  if (!isDesktop() || anim) return;
  if (event.key === 'ArrowLeft' && currentAct === 0) {
    event.preventDefault();
    goToAct(1);
  } else if (event.key === 'ArrowRight' && currentAct === 1) {
    event.preventDefault();
    goToAct(0);
  }
});

window.addEventListener(
  'resize',
  () => {
    if (isDesktop()) applyFrame();
  },
  { passive: true },
);

window.addEventListener('hashchange', () => {
  if (location.hash === '#catalogue') {
    goToAct(1);
  } else if (location.hash === '#festival' && festivalIds.size > 0) {
    goToAct(1);
    const firstIdx = allItems.findIndex((p) => festivalIds.has(String(p.id)));
    if (firstIdx >= 0) openRice(firstIdx);
  } else if (location.hash === '' || location.hash === '#top') {
    goToAct(0);
  }
});

// --- Living Hero Media (Supports .webp Stills AND .mp4 Films) ----------------
/** @param {string[]} sources */
function mountHeroMedia(sources) {
  /** @type {HTMLElement[]} */
  const sharpNodes = [];
  /** @type {HTMLButtonElement[]} */
  const dots = [];
  let active = 0;
  /** @type {ReturnType<typeof setInterval> | null} */
  let timer = null;

  const updateAppLinks = (/** @type {string} */ src) => {
    const film = (src.match(/(\d{2})\.mp4$/) ?? [])[1];
    if (!film) return;
    for (const link of document.querySelectorAll('a[href^="/app/"]')) {
      if (link.getAttribute('href')?.startsWith('/app/#')) continue;
      link.setAttribute('href', `/app/?film=${film}`);
    }
  };

  /** @param {number} next */
  const show = (next) => {
    active = ((next % sources.length) + sources.length) % sources.length;
    sharpNodes.forEach((node, i) => {
      const on = i === active;
      node.classList.toggle('is-on', on);
      if (node instanceof HTMLVideoElement) {
        if (on && !calm.matches && !document.hidden) {
          node.currentTime = 0;
          node.play().catch(() => {});
        } else {
          node.pause();
        }
      }
    });
    dots.forEach((dot, i) => dot.classList.toggle('is-on', i === active));
    sceneTitle.textContent = C.home.sceneTitles[active] ?? C.hero.filmN(faDigits(active + 1));
    updateAppLinks(sources[active]);
  };

  sources.forEach((src, index) => {
    const label = C.home.sceneTitles[index] ?? C.hero.filmN(faDigits(index + 1));
    const stillSrc = isStill(src) ? src : src.replace(/\.mp4$/, '.jpg');
    if (isStill(src)) {
      sharpNodes.push(h('img', { src, alt: label, class: index === 0 ? 'is-on' : '', decoding: 'async' }));
    } else {
      const video = /** @type {HTMLVideoElement} */ (
        h('video', {
          src,
          poster: stillSrc,
          muted: true,
          playsinline: true,
          preload: index === 0 ? 'auto' : 'metadata',
          disablepictureinpicture: true,
          class: index === 0 ? 'is-on' : '',
          'aria-hidden': 'true',
          tabindex: '-1',
        })
      );
      video.muted = true;
      video.addEventListener('ended', () => {
        if (index === active) show(active + 1);
      });
      sharpNodes.push(video);
    }
    dots.push(
      /** @type {HTMLButtonElement} */ (
        h('button', {
          type: 'button',
          class: `sdot${index === 0 ? ' is-on' : ''}`,
          'aria-label': C.hero.filmN(faDigits(index + 1)),
          onclick: () => show(index),
        })
      ),
    );
  });

  heroMedia.replaceChildren(...sharpNodes);
  sceneDots.replaceChildren(...(sources.length > 1 ? dots : []));
  show(0);

  if (sources.length > 1) {
    timer = setInterval(() => {
      if (calm.matches || document.hidden || currentAct !== 0 || anim) return;
      if (isStill(sources[active])) show(active + 1);
    }, STILL_MS);
    document.addEventListener('visibilitychange', () => {
      const cur = sharpNodes[active];
      if (cur instanceof HTMLVideoElement) {
        if (document.hidden || calm.matches) cur.pause();
        else cur.play().catch(() => {});
      }
    });
  }
  void timer;
}

// --- Act 2 State: Equal-Sized Circular Bowls + Bright White Glass Drawer -----
/** @type {any[]} */
let allItems = [];
/** @type {Set<string>} */
let festivalIds = new Set();
/** @type {number | null} */
let activeIdx = null;
let slideIdx = 0;
let slideCount = 3;
/** @type {HTMLElement | null} */
let activeTrack = null;
/** @type {HTMLElement[]} */
let activeSlideEls = [];
/** @type {HTMLButtonElement[]} */
let activeDotEls = [];
/** @type {HTMLElement | null} */
let activeGoBtn = null;
/** @type {string | null} */
let activeProductId = null;

/** @returns {Record<string, number>} */
function cartQtyMap() {
  /** @type {Record<string, number>} */
  const map = {};
  for (const line of cartLines()) map[String(line.id)] = line.n;
  return map;
}

/** @param {number} idx */
function openRice(idx) {
  if (idx < 0 || idx >= allItems.length) return;
  const changed = activeIdx !== idx;
  activeIdx = idx;
  if (changed) slideIdx = 0;
  const prof = profileOf(allItems[idx], idx);
  tintTarget = prof.tint;
  document.body.classList.add('has-drawer');
  specDrawer.setAttribute('aria-hidden', 'false');
  syncBowlsSelection();
  renderDrawer();
}

function closeDrawer() {
  activeIdx = null;
  activeProductId = null;
  activeGoBtn = null;
  tintTarget = [1.01, 1.05, 1.01];
  document.body.classList.remove('has-drawer');
  specDrawer.setAttribute('aria-hidden', 'true');
  syncBowlsSelection();
}

/** @param {number} next */
function setSlide(next) {
  if (slideCount <= 0) return;
  slideIdx = ((next % slideCount) + slideCount) % slideCount;
  positionFilmstrip();
}

function positionFilmstrip() {
  if (!activeTrack) return;
  activeTrack.style.transform = `translate3d(${slideIdx * 100}%, 0, 0)`;
  activeSlideEls.forEach((el, i) => el.classList.toggle('is-on', i === slideIdx));
  activeDotEls.forEach((dot, i) => {
    const on = i === slideIdx;
    dot.classList.toggle('is-on', on);
    dot.setAttribute('aria-selected', on ? 'true' : 'false');
  });
}

// Click empty paddy space or scrim to smoothly close the left drawer
paddyArea.addEventListener('click', (event) => {
  if (activeIdx === null) return;
  const t = /** @type {HTMLElement} */ (event.target);
  if (!document.body.contains(t) || t.closest('.hz-bowl-node, button, a')) return;
  closeDrawer();
});
drawerScrim.addEventListener('click', () => {
  if (activeIdx !== null) closeDrawer();
});

function syncBowlsSelection() {
  const qtys = cartQtyMap();
  bowlEls.forEach((node, i) => {
    const on = i === activeIdx;
    node.classList.toggle('is-on', on);
    node.setAttribute('aria-selected', on ? 'true' : 'false');
    const item = allItems[i];
    if (!item) return;
    const qty = qtys[String(item.id)] ?? 0;
    const badge = node.querySelector('.hz-node-qty');
    if (badge) {
      badge.textContent = qty > 0 ? faDigits(qty) : '';
      /** @type {HTMLElement} */ (badge).hidden = qty === 0;
    }
  });
  if (activeIdx !== null && allItems[activeIdx]) {
    stageHint.textContent = `${allItems[activeIdx].name} انتخاب شد · برای ورق‌زدن عکس‌ها روی تصویر بکشید یا نقطه‌های زیرش را بزنید`;
  } else {
    stageHint.textContent = 'روی هر برنج بزنید تا تصاویر و مشخصات در سمت چپ باز شود';
  }
  if (activeGoBtn && activeProductId) {
    const n = qtys[activeProductId] ?? 0;
    activeGoBtn.hidden = n === 0;
  }
}

onCartChange(() => syncBowlsSelection());

function renderBowls() {
  const qtys = cartQtyMap();
  bowlsStage.dataset.count = String(allItems.length);
  if (!allItems.length) {
    bowlEls = [];
    bowlsStage.replaceChildren(h('div', { class: 'hz-empty' }, C.catalogue.empty));
    return;
  }

  const nodes = allItems.map((product, i) => {
    const prof = profileOf(product, i);
    const available = product.availability === 'available';
    const pricing = bagPriceOf(product);
    const pics = Array.isArray(product.pictures) ? product.pictures : product.picture ? [product.picture] : [];
    const qty = qtys[String(product.id)] ?? 0;
    const hasRating = Boolean(product.rating?.count && product.rating?.average);
    const topTag = hasRating
      ? `★ ${faDigits(String(product.rating.average).replace('.', '٫'))}`
      : pricing?.festive
        ? `٪${faDigits(Math.round((1 - product.festival_price / product.list_price) * 100))} ${C.festival.off}`
        : prof.origin.split('·')[0].trim();

    const core = h('div', { class: 'hz-bowl-core' });
    if (pics[0]) {
      const im = /** @type {HTMLImageElement} */ (
        h('img', { src: pics[0], alt: product.name, draggable: 'false' })
      );
      im.addEventListener('error', () => im.remove(), { once: true });
      core.append(im);
    } else {
      core.append(h('span', { class: 'hz-bowl-fallback' }, product.name.slice(0, 1)));
    }

    const qtyBadge = /** @type {HTMLElement} */ (h('span', { class: 'hz-node-qty num' }, qty > 0 ? faDigits(qty) : ''));
    qtyBadge.hidden = qty === 0;

    const ring = h(
      'div',
      { class: 'hz-bowl-ring' },
      h('span', { class: 'hz-node-tag num' }, h('b', null, topTag)),
      qtyBadge,
      core,
    );

    const priceLine = !available
      ? h('em', { class: 'is-out' }, C.catalogue.unavailable)
      : pricing
        ? h('em', { class: 'num' }, `${money(pricing.bag)} ${C.catalogue.rial}`)
        : h('em', null, C.catalogue.askPrice);

    const cap = h(
      'div',
      { class: 'hz-node-cap' },
      h('strong', null, prof.short),
      h('small', null, prof.tag),
      priceLine,
    );

    const btn = h(
      'button',
      {
        type: 'button',
        class: `hz-bowl-node${i === activeIdx ? ' is-on' : ''}${available ? '' : ' is-out'}`,
        'data-slot': String(i),
        role: 'option',
        'aria-selected': i === activeIdx ? 'true' : 'false',
        onclick: () => openRice(i),
      },
      ring,
      cap,
    );
    return btn;
  });

  bowlEls = nodes;
  bowlsStage.replaceChildren(...nodes);
  // Keep crawlable semantic product links in post-JS DOM (accessible to screen readers & Googlebot)
  const srNav = h(
    'nav',
    { class: 'sr-only-nav', 'aria-label': 'فهرست مستقیم برنج‌های کندوج' },
    allItems.map((p) => h('a', { href: `./?open=${encodeURIComponent(p.id)}#catalogue` }, p.name)),
  );
  actShop.querySelector('.sr-only-nav')?.remove();
  actShop.append(srNav);
  syncBowlsSelection();
  if (isDesktop()) applyFrame();
}

function renderDrawer() {
  if (activeIdx === null || !allItems[activeIdx]) return;
  const product = allItems[activeIdx];
  const prof = profileOf(product, activeIdx);
  const available = product.availability === 'available';
  const pricing = bagPriceOf(product);
  const pics = Array.isArray(product.pictures) ? product.pictures : product.picture ? [product.picture] : [];
  const href = `/products/${encodeURIComponent(product.id)}`;
  const packText = packLine(product) || product.unit || 'کیسهٔ ۱۰ کیلوگرمی';
  const hasRating = Boolean(product.rating?.count && product.rating?.average);

  /** @type {{ kind: 'bowl' | 'macro' | 'photo', src: string, alt: string }[]} */
  const slides = [];
  if (pics[0]) slides.push({ kind: 'bowl', src: pics[0], alt: product.name });
  if (pics[1]) slides.push({ kind: 'macro', src: pics[1], alt: `${C.home.grainView} ${product.name}` });
  for (let k = 2; k < pics.length; k++) {
    slides.push({ kind: 'photo', src: pics[k], alt: product.name });
  }
  slides.push({ kind: 'photo', src: PLATTER_SRC, alt: `پخت ${product.name}` });
  slideCount = slides.length;
  slideIdx = clamp(slideIdx, 0, Math.max(0, slideCount - 1));

  // Header
  const originEl = h(
    'div',
    { class: 'hz-d-origin' },
    h('span', null, prof.origin),
    hasRating
      ? h('span', { class: 'hz-star-pill num' }, `★ ${faDigits(String(product.rating.average).replace('.', '٫'))}`)
      : pricing?.festive
        ? h('span', { class: 'hz-star-pill num' }, `٪${faDigits(Math.round((1 - product.festival_price / product.list_price) * 100))} ${C.festival.off}`)
        : null,
  );
  const closeBtn = h(
    'button',
    { type: 'button', class: 'hz-close', 'aria-label': C.cart.close, onclick: () => closeDrawer() },
    iconSvg('M2 2l10 10M12 2L2 12'),
  );

  // Full-width overlay-free photo gallery + centered pagination dots
  const track = h('div', { class: 'hz-film-track' });
  /** @type {HTMLElement[]} */
  const slideNodes = [];
  slides.forEach((s) => {
    const media = h('div', { class: `hz-film-media${s.kind === 'bowl' ? ' is-bowl' : s.kind === 'macro' ? ' is-macro' : ' is-platter'}` });
    if (s.kind === 'macro') {
      media.style.backgroundImage = `url("${s.src}")`;
      media.style.backgroundSize = '128% auto';
      media.style.backgroundPosition = '50% 50%';
    } else {
      const im = /** @type {HTMLImageElement} */ (h('img', { src: s.src, alt: s.alt, decoding: 'async', draggable: 'false' }));
      media.append(im);
    }
    const slideEl = h('div', { class: `hz-film-slide${s.kind === 'macro' ? ' is-macro' : ''}` }, media);
    if (s.kind === 'macro') {
      slideEl.addEventListener('pointermove', (event) => {
        if (!slideEl.classList.contains('is-on')) return;
        const r = slideEl.getBoundingClientRect();
        const nx = (event.clientX - r.left) / Math.max(1, r.width);
        const ny = (event.clientY - r.top) / Math.max(1, r.height);
        media.style.backgroundPosition = `${(18 + nx * 64).toFixed(1)}% ${(18 + ny * 64).toFixed(1)}%`;
      });
    }
    slideNodes.push(slideEl);
    track.append(slideEl);
  });

  const vp = h('div', { class: 'hz-film-vp' }, track);
  let startX = /** @type {number | null} */ (null);
  let moved = false;
  vp.addEventListener('pointerdown', (event) => {
    startX = event.clientX;
    moved = false;
  });
  vp.addEventListener('pointermove', (event) => {
    if (startX !== null && Math.abs(event.clientX - startX) > 10) moved = true;
  });
  vp.addEventListener('pointerup', (event) => {
    if (startX === null) return;
    const dx = event.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 34) {
      setSlide(dx > 0 ? slideIdx + 1 : slideIdx - 1);
      return;
    }
    if (!moved && slideCount > 1) setSlide(slideIdx + 1);
  });

  const dotEls = slides.map((s, idx) =>
    /** @type {HTMLButtonElement} */ (
      h('button', {
        type: 'button',
        class: 'hz-film-dot',
        role: 'tab',
        'aria-label': s.alt,
        onclick: () => setSlide(idx),
      })
    ),
  );
  const dotsRow = h('div', { class: 'hz-film-dots', role: 'tablist', 'aria-label': product.name }, ...dotEls);
  const filmWrap = h('div', { class: 'hz-film-wrap' }, vp, dotsRow);

  // Clean 3-column typographic specs (zero filling bars!)
  const specGrid = h(
    'div',
    { class: 'hz-spec-grid' },
    h('div', { class: 'hz-spec-cell' }, h('span', null, 'عطر طبیعی'), h('strong', null, prof.aroma)),
    h('div', { class: 'hz-spec-cell' }, h('span', null, 'قدکشیدن'), h('strong', { class: 'num' }, prof.length)),
    h('div', { class: 'hz-spec-cell' }, h('span', null, 'بافت پخت'), h('strong', null, prof.soft)),
  );
  const specMeta = h(
    'div',
    { class: 'hz-spec-meta' },
    h('span', null, 'بهترین پخت: ', h('strong', null, prof.cook)),
    h('span', null, `${packText} · یکدست`),
  );

  // Purchase footer wired directly to live cart.js
  const buyFooter = h('div', { class: 'hz-d-buy' });
  const portionChip =
    pricing && pricing.packed && product.pack_content_milli >= 5000
      ? h(
          'span',
          { class: 'hz-portion-pill num' },
          `هر پُرس فقط ${money(Math.round(pricing.bag / 10 / 110 / 100) * 100)} تومان · ≈ ۱۱۰ پُرس`,
        )
      : h('span', { class: 'hz-portion-pill' }, packText);

  const availChip = available
    ? h('span', { class: 'hz-avail' }, h('i', { 'aria-hidden': 'true' }), 'موجود')
    : h('span', { class: 'hz-avail is-out' }, C.catalogue.unavailable);

  buyFooter.append(h('div', { class: 'hz-buy-top' }, portionChip, availChip));

  if (pricing) {
    const priceRow = h(
      'div',
      { class: 'hz-price-row' },
      h(
        'div',
        { class: 'hz-price-big num' },
        pricing.festive ? h('s', { class: 'hz-price-was' }, `${money(pricing.listBag)} `) : null,
        money(pricing.bag),
        ' ',
        h('small', null, C.catalogue.rial),
      ),
      pricing.packed
        ? h('span', { class: 'hz-price-kg num' }, `کیلویی ${money(pricing.unitPrice)} ${C.catalogue.rial}`)
        : null,
    );
    buyFooter.append(priceRow);
  } else {
    buyFooter.append(h('div', { class: 'hz-price-row' }, h('span', { class: 'hz-price-kg' }, C.catalogue.askPrice)));
  }

  activeProductId = String(product.id);
  activeGoBtn = null;

  if (available && pricing) {
    const stepEl = stepper(product);
    const goBtn = h('a', { class: 'hz-cta-go', href: '../checkout/index.html?step=cart&from=theme1' }, `${C.cart.checkout} ←`);
    const curQty = cartQtyMap()[activeProductId] ?? 0;
    goBtn.hidden = curQty === 0;
    activeGoBtn = goBtn;
    buyFooter.append(h('div', { class: 'hz-buy-actions' }, stepEl, goBtn));
  } else if (!available) {
    buyFooter.append(h('div', { class: 'hz-buy-actions' }, notifyButton(product, () => location.assign(`${href}#notify`))));
  }

  

  specDrawer.replaceChildren(
    h('div', { class: 'hz-d-head' }, originEl, closeBtn),
    h('h2', { class: 'hz-d-title' }, product.name),
    filmWrap,
    h('p', { class: 'hz-d-desc' }, prof.desc),
    specGrid,
    specMeta,
    buyFooter,
  );

  activeTrack = track;
  activeSlideEls = slideNodes;
  activeDotEls = dotEls;
  positionFilmstrip();
}

// --- Festival Pill on Hero ---------------------------------------------------
/** @param {any} festival */
function announceFestival(festival) {
  heroCopy.querySelector('.festival-pill')?.remove();
  if (!festival || !Array.isArray(festival.items) || festival.items.length === 0) {
    festivalIds = new Set();
    return;
  }
  festivalIds = new Set(festival.items.map((/** @type {any} */ item) => String(item.id)));
  const days = Math.max(0, Math.ceil((Date.parse(festival.ends_at) - Date.now()) / 86_400_000));
  const pill = h(
    'button',
    {
      type: 'button',
      class: 'festival-pill',
      onclick: () => {
        goToAct(1);
        const firstIdx = allItems.findIndex((p) => festivalIds.has(String(p.id)));
        if (firstIdx >= 0) setTimeout(() => openRice(firstIdx), 600);
      },
    },
    h('span', { class: 'festival-pill-tag' }, C.festival.kicker),
    h('strong', null, festival.title),
    h('span', { class: 'festival-pill-clock' }, days > 0 ? C.festival.daysLeft(faDigits(days)) : C.festival.lastDay),
    h('span', { class: 'festival-pill-go' }, `${C.festival.see} ←`),
  );
  heroCopy.prepend(pill);
}

// --- Live Catalogue Fetch ----------------------------------------------------
async function loadCatalogue() {
  bowlsStage.replaceChildren(
    h('div', { class: 'hz-skeleton' }),
    h('div', { class: 'hz-skeleton' }),
    h('div', { class: 'hz-skeleton' }),
    h('div', { class: 'hz-skeleton' }),
    h('div', { class: 'hz-skeleton' }),
  );
  bowlsStage.setAttribute('aria-busy', 'true');
  try {
    const token = sessionToken();
    const response = await fetch('./catalogue.json', {
      cache: 'no-store',
      credentials: 'omit',
      headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
    if (!response.ok) throw new Error(String(response.status));
    const answer = await response.json();
    bowlsStage.removeAttribute('aria-busy');

    if (Array.isArray(answer.hero_videos) && answer.hero_videos.length) {
      mountHeroMedia(answer.hero_videos);
    } else if (answer.hero_picture) {
      mountHeroMedia([answer.hero_picture]);
    } else if (answer.field) {
      heroMedia.replaceChildren(paddy(answer.field));
    }

    initPanoramicPaddy();
    announceFestival(answer.festival);
    allItems = Array.isArray(answer.items) ? answer.items : [];
    renderBowls();

    if (location.hash === '#festival' && festivalIds.size > 0) {
      goToAct(1, true);
      const firstIdx = allItems.findIndex((p) => festivalIds.has(String(p.id)));
      if (firstIdx >= 0) openRice(firstIdx);
    } else if (location.hash === '#catalogue') {
      goToAct(1, true);
      const openId = new URLSearchParams(location.search).get('open');
      if (openId) { const oi = allItems.findIndex((p) => String(p.id) === openId); if (oi >= 0) openRice(oi); }
    }
  } catch {
    bowlsStage.removeAttribute('aria-busy');
    bowlsStage.replaceChildren(
      h(
        'div',
        { class: 'hz-empty is-error' },
        h('p', null, C.catalogue.failed),
        h('button', { type: 'button', class: 'btn-classic-gold', onclick: loadCatalogue }, C.catalogue.retry),
      ),
    );
  }
}

// Keep mobile bottom tabbar current state synced on vertical scroll
const mobileTabs = /** @type {HTMLAnchorElement[]} */ ([...document.querySelectorAll('.tabbar a[data-for]')]);
const observer = new IntersectionObserver(
  (entries) => {
    if (isDesktop()) return;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      for (const tab of mobileTabs) {
        if (tab.dataset.for === entry.target.id) tab.setAttribute('aria-current', 'true');
        else tab.removeAttribute('aria-current');
      }
    }
  },
  { rootMargin: '-45% 0px -50% 0px' },
);
observer.observe(actHero);
observer.observe(actShop);

loadCatalogue();
if (isDesktop()) applyFrame();
requestAnimationFrame(tick);
