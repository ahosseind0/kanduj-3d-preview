// Real rice, in the wind: a photograph, moved.
//
// The picture is `assets/media/paddy.webp`, a strip of a photograph of a rice
// field, prepared once by server/tool/make_paddy.py, which also writes down
// what kind of view it is. The wind is different in each, because a wind does
// not look the same from every distance:
//
// * **far** — a field seen from standing height, running away to its far
//   edge. The wind is drawn where it really is, on the ground: waves crossing
//   the field, shorter and closer together with distance, seen mostly as
//   light — the paler and darker bands that travel over ripe grain — and as a
//   small sway of the plants nearest the eye.
// * **close** — taken among the plants, with `paddy-near.png`, a grey picture
//   of what is near. The plants in focus sway; the field gone soft behind
//   them stays where it is, as it would to an eye standing there.
// * **cutout** — plants with their sky made transparent: every one sways,
//   held at its root on the bottom edge and freest at its tip.
//
// A far or close view has a top edge, and it dissolves into the page.
//
// It is one small shader — not a video, not a library. It costs nothing when
// it is not looked at (it stops out of view and in a hidden tab), it draws
// one still frame for a visitor who has asked their device for less motion,
// and where WebGL is missing the photograph is simply shown, still.

const VERTEX = `
attribute vec2 a_corner;
varying vec2 v_at;
void main() {
  v_at = vec2(a_corner.x * 0.5 + 0.5, 0.5 - a_corner.y * 0.5);  // 0,0 is the top left
  gl_Position = vec4(a_corner, 0.0, 1.0);
}`;

const FRAGMENT = `
precision highp float;
uniform sampler2D u_photo;
uniform sampler2D u_near;
uniform vec2 u_size;      // the band, in CSS pixels
uniform float u_strip;    // how wide the photograph is when it is as tall as the band
uniform float u_reach;    // how far the freest point travels, in CSS pixels
uniform float u_time;
uniform float u_view;     // 0 a cut-out, 1 a close view, 2 a far one
uniform float u_horizon;  // far: how far above the picture's top the field's far edge is, in picture heights
varying vec2 v_at;

// The strip, then its mirror image, then the strip again: a point pushed past
// an edge finds more field there, not a smear of the last pixel.
float mirrored(float u) { return abs(mod(u + 1.0, 2.0) - 1.0); }

void main() {
  float scene = step(0.5, u_view);
  float far = step(1.5, u_view);
  float x = v_at.x * u_size.x;
  float y = v_at.y * u_size.y;
  float up = 1.0 - v_at.y;                          // 0 at the foot of the band, 1 at its top

  // A scene is grown to fill the width; a cut-out keeps its size and repeats.
  float grow = mix(1.0, max(1.0, u_size.x / u_strip), scene);
  float wide = u_strip * grow;
  float left = (u_size.x - wide) * 0.5;
  float tall = u_size.y * grow;                     // its foot stays on the foot of the band
  vec2 here = vec2((x - left) / wide, 1.0 - (u_size.y - y) / tall);  // this point, in the picture

  // --- Among the plants (a cut-out, a close view): swells as wide as the page,
  // all travelling to the right, rising and falling with a gust that itself
  // drifts across; and leaves trembling faster than stems sway.
  float gust = 0.5 + 0.5 * sin(u_time * 0.21 + x * 0.0011);
  float swell = sin(x * 0.0058 - u_time * 0.83) * 0.55 + sin(x * 0.0023 - u_time * 0.41 + 1.7) * 0.60;
  float ripple = sin(x * 0.019 - u_time * 2.1 + 0.6) * 0.22;
  float tremble = sin(x * 0.11 + u_time * 5.7 + up * 7.0) * 0.035 + sin(x * 0.27 - u_time * 7.9) * 0.018;
  float among = (0.3 + swell + ripple) * (0.35 + 0.65 * gust) + tremble * (0.5 + gust);
  // How freely this point moves: by its height above the root, or by how near it is.
  float near = texture2D(u_near, vec2(mirrored(here.x), here.y)).r;
  float rooted = smoothstep(0.0, 1.0, up) * (0.45 + 0.55 * up);
  float lift = mix(rooted, near * (0.55 + 0.45 * up), scene);

  // --- Over a field seen from afar: the waves are on the ground. A point of
  // the picture is a place on the field — so far to the side, so far away —
  // and the waves cross that, which is what makes them crowd together and
  // slow down towards the far edge, as they do.
  float depth = max(here.y + u_horizon, 0.05);      // 0 at the field's far edge, growing towards the eye
  float size = depth / (1.0 + u_horizon);           // how large a plant is drawn there; 1 at the foot
  float aside = (x - u_size.x * 0.5) / tall / depth;
  float away = 1.0 / depth;
  float squall = 0.5 + 0.5 * sin(u_time * 0.17 + aside * 0.35 + away * 0.4);
  float waves = sin(aside * 2.4 + away * 1.3 - u_time * 0.95) * 0.55
              + sin(aside * 1.1 - away * 2.1 - u_time * 0.52 + 1.7) * 0.50
              + sin(aside * 6.3 + away * 3.7 - u_time * 1.9 + 0.4) * 0.20;
  waves *= 0.4 + 0.6 * squall;
  // And each plant shivers on its own, at about its own width.
  float shiver = sin(aside * 40.0 + away * 23.0 - u_time * 6.5) * 0.12 + sin(aside * 71.0 - away * 31.0 + u_time * 8.3) * 0.08;

  float push = mix(among * lift, (waves + shiver * (0.5 + squall)) * size, far);

  // Where this point of the picture came from. A leaning stalk is also a
  // little lower than a standing one.
  vec2 from = vec2(x - push * u_reach, y - abs(push) * u_reach * 0.2 * mix(up, 1.0, far));
  vec2 uv = vec2(mirrored((from.x - left) / wide), 1.0 - (u_size.y - from.y) / tall);
  // The bias asks for a crisper copy of the picture than the card would pick.
  vec4 colour = texture2D(u_photo, uv, -0.7) * step(0.0, uv.y);

  // Grain bowed by the wind shows a different face to the light: from afar
  // that, more than any movement, is what a wind over a field looks like.
  float shine = mix(0.06 * push * scene, 0.075 * waves * (0.55 + 0.45 * size), far);
  colour.rgb *= 1.0 + shine;
  // A scene has a top edge, and it dissolves into the page.
  gl_FragColor = colour * mix(1.0, smoothstep(0.0, 0.45, v_at.y), scene);
}`;

const FRAME_MS = 1000 / 30;
const VIEWS = { cutout: 0, close: 1, far: 2 };
/** How far the freest point travels, as a share of the band's height. */
const REACH = { cutout: 0.075, close: 0.05, far: 0.012 };

/** @param {WebGLRenderingContext} gl @param {number} type @param {string} source */
function compile(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null; // a lost context gives none
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

/** The nearest power of two to `value`, which is what lets a texture keep smaller copies of itself. */
const powerOfTwo = (/** @type {number} */ value) => 2 ** Math.max(0, Math.round(Math.log2(value)));

/**
 * A picture as a texture, redrawn at a power-of-two size so that a field shown
 * smaller than it was photographed does not shimmer as it moves.
 * @param {WebGLRenderingContext} gl @param {number} unit @param {CanvasImageSource | null} picture @param {number} width @param {number} height
 */
function texture(gl, unit, picture, width, height) {
  const sheet = document.createElement('canvas');
  sheet.width = width;
  sheet.height = height;
  const pen = sheet.getContext('2d');
  if (!pen) return false;
  if (picture) pen.drawImage(picture, 0, 0, width, height);
  else {
    pen.fillStyle = '#fff'; // no map: everything is near
    pen.fillRect(0, 0, width, height);
  }
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return gl.getError() === gl.NO_ERROR;
}

/**
 * The renderer, or null where it cannot run: no WebGL, or a device whose
 * shaders cannot count precisely enough for the wind.
 * @param {HTMLCanvasElement} canvas
 * @param {HTMLImageElement} photo
 * @param {HTMLImageElement | null} near the map of what is near, for a close view
 * @param {{ view: 'cutout' | 'close' | 'far', horizon: number }} about
 */
function renderer(canvas, photo, near, about) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const precision = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  if (!precision || precision.precision === 0) return null;

  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'a_corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const aspect = photo.naturalWidth / photo.naturalHeight;
  const width = gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096 ? 4096 : 2048;
  if (!texture(gl, 0, photo, width, powerOfTwo(width / aspect))) return null;
  if (!texture(gl, 1, near, near ? 1024 : 2, near ? powerOfTwo(1024 / aspect) : 2)) return null;

  const at = (/** @type {string} */ name) => gl.getUniformLocation(program, name);
  const uniform = { size: at('u_size'), strip: at('u_strip'), reach: at('u_reach'), time: at('u_time') };
  gl.uniform1i(at('u_photo'), 0);
  gl.uniform1i(at('u_near'), 1);
  gl.uniform1f(at('u_view'), VIEWS[about.view]);
  gl.uniform1f(at('u_horizon'), about.horizon);
  gl.clearColor(0, 0, 0, 0);

  return {
    /** @param {number} bandWidth @param {number} bandHeight in CSS pixels */
    resize(bandWidth, bandHeight) {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(bandWidth * ratio);
      canvas.height = Math.round(bandHeight * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniform.size, bandWidth, bandHeight);
      gl.uniform1f(uniform.strip, bandHeight * aspect);
    },
    /** @param {number} seconds @param {number} reach how far the freest point travels, CSS pixels */
    draw(seconds, reach) {
      gl.uniform1f(uniform.time, seconds);
      gl.uniform1f(uniform.reach, reach);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}

/** A picture, loaded; null for none asked for; a refusal if it cannot be had. */
function load(/** @type {string | null} */ source) {
  if (!source) return Promise.resolve(null);
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', reject);
    image.src = source;
  });
}

/**
 * The band with the field in it. Purely decorative: nothing in it is read out.
 * @param {{ picture: string, view: string, near: string | null, horizon: number }} field
 *   what the server says about the photograph (`field` of /api/v1/public/catalogue)
 */
export function paddy(field) {
  const view = /** @type {'cutout' | 'close' | 'far'} */ (Object.hasOwn(VIEWS, field.view) ? field.view : 'cutout');
  const about = { view, horizon: Number.isFinite(field.horizon) && field.horizon > 0 ? field.horizon : 0.5 };
  const holder = document.createElement('div');
  holder.className = view === 'cutout' ? 'paddy' : 'paddy is-scene';
  holder.setAttribute('aria-hidden', 'true');

  /** The photograph as it is, where it cannot be moved. */
  const showStill = () => {
    holder.replaceChildren();
    holder.classList.add('is-still');
    holder.style.backgroundImage = `url("${field.picture}")`;
  };

  Promise.all([load(field.picture), load(view === 'close' ? field.near : null)]).then(([photo, near]) => {
    const canvas = document.createElement('canvas');
    const drawn = photo ? renderer(canvas, photo, near, about) : null;
    if (!drawn) {
      showStill();
      return;
    }
    holder.append(canvas);

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let seen = false;
    let last = 0;
    let frame = 0;
    let lost = false;
    const reach = () => (calm.matches ? 0 : height * REACH[view]);

    function tick(/** @type {number} */ now) {
      frame = 0;
      if (lost || !seen || document.hidden || calm.matches) return;
      if (now - last >= FRAME_MS) {
        last = now;
        drawn?.draw(now / 1000, reach());
      }
      frame = requestAnimationFrame(tick);
    }
    const wake = () => {
      if (lost) return;
      if (calm.matches && width) drawn.draw(0, 0);
      if (!frame && seen && !document.hidden && !calm.matches) frame = requestAnimationFrame(tick);
    };

    new ResizeObserver(() => {
      const box = holder.getBoundingClientRect();
      if (lost || box.width === 0 || box.height === 0) return;
      width = box.width;
      height = box.height;
      drawn.resize(width, height);
      drawn.draw(performance.now() / 1000, reach());
    }).observe(holder);
    new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      wake();
    }).observe(holder);
    document.addEventListener('visibilitychange', wake);
    calm.addEventListener('change', wake);
    // A graphics card can take its memory back at any time; the still
    // photograph is the honest answer to that.
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      cancelAnimationFrame(frame);
      lost = true;
      showStill();
    });
  }, showStill);
  return holder;
}
