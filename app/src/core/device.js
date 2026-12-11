// @ts-check
// Which room the portal is drawn in (ADR 016 §6): the installed app, a phone's
// browser, or a desktop. Told by what the browser can do — installed or not,
// and how wide — never by its name. A wide window is the desktop room even when
// installed or on a touch screen: it is drawn as the site, never as a phone. The answer is written on
// <html data-device="…"> and kept up to date, so the stylesheet draws the same
// page three ways and resizing a window loses nothing.

/** @typedef {'app' | 'phone' | 'desk'} Device */

const installed = window.matchMedia('(display-mode: standalone)');
const wide = window.matchMedia('(min-width: 1024px)');

/** @returns {Device} */
export function device() {
  if (wide.matches) return 'desk';
  return installed.matches || /** @type {any} */ (navigator).standalone === true ? 'app' : 'phone';
}

/** Writes the room on the page now and whenever it changes. */
export function watchDevice() {
  const write = () => {
    document.documentElement.dataset.device = device();
  };
  installed.addEventListener('change', write);
  wide.addEventListener('change', write);
  write();
}
