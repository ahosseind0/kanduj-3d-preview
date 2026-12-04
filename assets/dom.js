// The node builder of the shop front and the owner's console. Text reaches the
// page only as text nodes — there is no innerHTML anywhere — so nothing a
// customer or a product name contains can become markup.

const FA = '۰۱۲۳۴۵۶۷۸۹';

/**
 * @param {string} tag
 * @param {Record<string, any> | null} [attrs]
 * @param {...any} children
 */
export function h(tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs ?? {})) {
    if (value === null || value === undefined || value === false) continue;
    if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else if (name === 'class') node.className = value;
    else node.setAttribute(name, value === true ? '' : String(value));
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export const faDigits = (/** @type {string | number} */ value) => String(value).replace(/\d/g, (d) => FA[Number(d)]);

/** 1900000 → `۱٬۹۰۰٬۰۰۰`. Money is a whole number of Rial. */
export const money = (/** @type {number} */ rial) => faDigits(String(Math.trunc(rial)).replace(/\B(?=(\d{3})+(?!\d))/g, '٬'));

/** 10000 → `۱۰`, 500 → `۰٫۵`: a quantity is thousandths of its unit. */
export function quantity(/** @type {number} */ milli) {
  const whole = Math.trunc(milli / 1000);
  const fraction = String(milli % 1000).padStart(3, '0').replace(/0+$/, '');
  return faDigits(fraction ? `${whole}٫${fraction}` : String(whole));
}

/** Left-to-right inside right-to-left text: a phone number, a code, an order number. */
export const ltr = (/** @type {string} */ text) => h('bdi', { dir: 'ltr', class: 'num' }, faDigits(text));

/**
 * Mounts an image inside `frame` over its existing placeholder so native
 * `loading="lazy"` triggers in layout; swaps cleanly on load and removes
 * itself on error so the placeholder stays intact without broken icons.
 * @param {HTMLElement} frame
 * @param {string} src
 * @param {{ alt?: string, eager?: boolean }} [opts]
 */
export function attachImage(frame, src, opts = {}) {
  const image = /** @type {HTMLImageElement} */ (
    h('img', {
      class: 'img-pending',
      alt: opts.alt ?? '',
      loading: opts.eager ? 'eager' : 'lazy',
      decoding: 'async',
    })
  );
  const show = () => {
    image.classList.remove('img-pending');
    frame.replaceChildren(image);
  };
  image.addEventListener('load', show, { once: true });
  image.addEventListener('error', () => image.remove(), { once: true });
  image.src = src;
  frame.append(image);
  if (image.complete && image.naturalWidth > 0) show();
}
