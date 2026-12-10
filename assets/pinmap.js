// @ts-check
// The buyer's pin (ADR 026 §4): a map that moves under a pin fixed at its
// centre, as the owner's app places a shop (ADR 014 §1). The phone's location
// moves the map; a drag moves it too; what it gives back is the centre. The
// tiles are OpenStreetMap's public ones, as in the owner's app; nothing is
// sent to them but the tiles asked for.

import { content as C } from './content.js';
import { h } from './dom.js';

const TILE = 256;
const MIN_ZOOM = 5;
const MAX_ZOOM = 19;
const T = C.checkout;

/** Latitude and longitude → pixels of the whole world at `zoom` (Web Mercator). */
function project(/** @type {number} */ lat, /** @type {number} */ lng, /** @type {number} */ zoom) {
  const size = TILE * 2 ** zoom;
  const sin = Math.sin((lat * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * size, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size };
}

function unproject(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ zoom) {
  const size = TILE * 2 ** zoom;
  const lng = (x / size) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / size;
  return { lat: (180 / Math.PI) * Math.atan(Math.sinh(n)), lng };
}

/**
 * @param {{ lat: number, lng: number, zoom: number, onMove: (at: { lat: number, lng: number }) => void }} start
 */
export function pinMap(start) {
  let zoom = start.zoom;
  let center = project(start.lat, start.lng, zoom);
  const layer = h('div', { class: 'pin-layer' });
  const view = h(
    'div',
    { class: 'pin-view', dir: 'ltr', role: 'application', 'aria-label': T.pinTitle, tabindex: '0' },
    layer,
    h('span', { class: 'pin-mark', 'aria-hidden': 'true' }),
    h('a', { class: 'pin-credit', href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener noreferrer' }, T.mapCredit),
  );
  /** @type {Map<string, HTMLImageElement>} */
  const tiles = new Map();

  function draw() {
    const width = view.clientWidth || 320;
    const height = view.clientHeight || 260;
    const left = center.x - width / 2;
    const top = center.y - height / 2;
    const count = 2 ** zoom;
    const wanted = new Set();
    for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + width) / TILE); tx++) {
      for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + height) / TILE); ty++) {
        if (ty < 0 || ty >= count) continue;
        const key = `${zoom}/${((tx % count) + count) % count}/${ty}`;
        wanted.add(`${key}@${tx}`);
        let tile = tiles.get(`${key}@${tx}`);
        if (!tile) {
          tile = /** @type {HTMLImageElement} */ (
            h('img', { class: 'pin-tile', src: `https://tile.openstreetmap.org/${key}.png`, alt: '', draggable: 'false', referrerpolicy: 'strict-origin-when-cross-origin' })
          );
          tiles.set(`${key}@${tx}`, tile);
          layer.append(tile);
        }
        tile.style.transform = `translate(${Math.round(tx * TILE - left)}px, ${Math.round(ty * TILE - top)}px)`;
      }
    }
    for (const [key, tile] of tiles) {
      if (!wanted.has(key)) {
        tile.remove();
        tiles.delete(key);
      }
    }
  }

  const here = () => unproject(center.x, center.y, zoom);
  const moved = () => start.onMove(here());

  function setZoom(/** @type {number} */ next) {
    const at = here();
    zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, next));
    center = project(at.lat, at.lng, zoom);
    for (const tile of tiles.values()) tile.remove();
    tiles.clear();
    draw();
  }

  /** @type {{ x: number, y: number, id: number } | null} */
  let drag = null;
  view.addEventListener('pointerdown', (event) => {
    if (/** @type {HTMLElement} */ (event.target).closest('button, a')) return;
    drag = { x: event.clientX, y: event.clientY, id: event.pointerId };
    view.setPointerCapture(event.pointerId);
    view.classList.add('is-dragging');
  });
  view.addEventListener('pointermove', (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    center = { x: center.x - (event.clientX - drag.x), y: center.y - (event.clientY - drag.y) };
    drag = { ...drag, x: event.clientX, y: event.clientY };
    draw();
  });
  const end = () => {
    if (!drag) return;
    drag = null;
    view.classList.remove('is-dragging');
    moved();
  };
  view.addEventListener('pointerup', end);
  view.addEventListener('pointercancel', end);
  // Arrows move it, + and − zoom: the map works without a pointer too.
  view.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[event.key];
    if (step) {
      event.preventDefault();
      center = { x: center.x + step[0], y: center.y + step[1] };
      draw();
      moved();
    } else if (event.key === '+' || event.key === '-') {
      setZoom(zoom + (event.key === '+' ? 1 : -1));
      moved();
    }
  });

  const zoomButton = (/** @type {string} */ label, /** @type {string} */ text, /** @type {number} */ by) =>
    h('button', { type: 'button', class: 'pin-zoom', 'aria-label': label, onclick: () => setZoom(zoom + by) }, text);
  const node = h('div', { class: 'pin-map' }, view, h('div', { class: 'pin-zooms' }, zoomButton(T.zoomIn, '+', 1), zoomButton(T.zoomOut, '−', -1)));
  new ResizeObserver(draw).observe(view);

  return {
    node,
    /** Marks the current centre of the map as picked by the buyer. */
    confirm() {
      moved();
    },
    /** Moves the map so the pin is at `lat`, `lng`. */
    goTo(/** @type {number} */ lat, /** @type {number} */ lng, /** @type {number} */ nextZoom = zoom) {
      zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom));
      center = project(lat, lng, zoom);
      for (const tile of tiles.values()) tile.remove();
      tiles.clear();
      draw();
      moved();
    },
  };
}
