// @ts-check
// The view layer: a node builder and a few shared pieces. Text only ever enters
// the page as a text node — there is no innerHTML anywhere in the portal, so a
// shop name or a remark written by anyone cannot become markup.

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * @typedef {Node | string | number | null | undefined | false} Leaf
 * @typedef {Leaf | Array<Leaf | Array<Leaf | Leaf[]>>} Child
 */

/** @param {Node} parent @param {Child[]} children */
function append(parent, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (Array.isArray(child)) append(parent, child);
    else parent.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

/**
 * @param {string} tag
 * @param {Record<string, any> | null} [props] `class`, `on<event>` listeners, `value` / `checked` /
 *   `disabled` as properties, everything else as an attribute
 * @param {...Child} children
 * @returns {HTMLElement}
 */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'value' || key === 'checked' || key === 'disabled') /** @type {any} */ (el)[key] = value;
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  append(el, children);
  return el;
}

const ICONS = {
  man: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM8.2 7.2c2 .9 5.6.9 7.6 0M4 21a8 8 0 0 1 16 0M10 15l2 2 2-2',
  woman: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM7.5 8c0 3-.7 5-2 6M16.5 8c0 3 .7 5 2 6M4 21a8 8 0 0 1 16 0',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  statement: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4',
  checks: 'M3 6h18v12H3zM3 10h18M7 15h4',
  orders: 'M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10',
  // The buyer's own icon in place of «بیشتر» (ADR 026 §6).
  more: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7 7 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z',
  pin: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  bell: 'M6 17v-6a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',
  back: 'M9 6l6 6-6 6',
  chevron: 'M15 6l-6 6 6 6',
  plus: 'M12 5v14M5 12h14',
  inbox: 'M4 5h16v14H4zM4 13h5l1 3h4l1-3h5',
  messages: 'M4 5h16v11H9l-5 4z',
  dashboard: 'M5 20v-9M11 20V5M17 20v-6M3 20h18',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
};

/** @param {keyof typeof ICONS} name */
export function icon(name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', ICONS[name]);
  svg.appendChild(path);
  return svg;
}

/** Replaces everything inside `parent`. */
export function mount(/** @type {Element} */ parent, /** @type {Child[]} */ ...children) {
  parent.replaceChildren();
  append(parent, children);
}

let toastTimer = 0;

/** A short line at the bottom of the screen that leaves by itself. */
export function toast(/** @type {string} */ text) {
  document.querySelector('.toast')?.remove();
  const el = h('div', { class: 'toast', role: 'status' }, text);
  document.body.appendChild(el);
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.remove(), 3500);
}

/**
 * Asks before something that cannot be taken back. Resolves true only on the
 * explicit button; the backdrop and Escape are a refusal.
 * @param {string} question
 * @param {{ yes: string, no: string }} labels
 * @returns {Promise<boolean>}
 */
export function confirmDialog(question, labels) {
  return new Promise((resolve) => {
    const close = (/** @type {boolean} */ answer) => {
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
      resolve(answer);
    };
    const onKey = (/** @type {KeyboardEvent} */ event) => {
      if (event.key === 'Escape') close(false);
    };
    const yes = h('button', { class: 'btn btn-danger', type: 'button', onclick: () => close(true) }, labels.yes);
    const backdrop = h(
      'div',
      {
        class: 'backdrop',
        onclick: (/** @type {MouseEvent} */ event) => {
          if (event.target === backdrop) close(false);
        },
      },
      h(
        'div',
        { class: 'dialog', role: 'alertdialog', 'aria-modal': 'true' },
        h('p', null, question),
        h('div', { class: 'row-actions' }, h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => close(false) }, labels.no), yes),
      ),
    );
    document.addEventListener('keydown', onKey);
    document.body.appendChild(backdrop);
    yes.focus();
  });
}
