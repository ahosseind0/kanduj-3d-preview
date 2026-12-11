// @ts-check
// Installing the app (a PWA). Chrome and Edge on Android and on a desktop offer
// their own prompt, which the page may call from a button; Safari on an iPhone
// has none, so it is told the two taps that do it. Nothing shows once the app
// runs installed.

import { h } from './dom.js';
import { S } from '../strings.js';

/** @type {any} The browser's install prompt, kept until a button asks for it. */
let deferred = null;
/** @type {Set<() => void>} */
const listeners = new Set();

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferred = event;
  listeners.forEach((fn) => fn());
});
window.addEventListener('appinstalled', () => {
  deferred = null;
  listeners.forEach((fn) => fn());
});

const installed = () => window.matchMedia('(display-mode: standalone)').matches || /** @type {any} */ (navigator).standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** A box that installs the app: a button where the browser can, the two taps on an iPhone, nothing once installed. */
export function installBox() {
  const box = h('div', { class: 'install-box' });
  const draw = () => {
    if (installed()) {
      box.replaceChildren();
      box.hidden = true;
      return;
    }
    box.hidden = false;
    if (deferred) {
      box.replaceChildren(
        h('strong', null, S.install.title),
        h(
          'button',
          {
            class: 'btn btn-primary',
            type: 'button',
            onclick: async () => {
              const prompt = deferred;
              deferred = null;
              await prompt.prompt();
              draw();
            },
          },
          S.install.button,
        ),
      );
    } else {
      box.replaceChildren(h('strong', null, S.install.title), h('small', null, isIos() ? S.install.ios : S.install.other));
    }
  };
  listeners.add(draw);
  draw();
  return box;
}
