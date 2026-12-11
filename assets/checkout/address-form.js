// @ts-check
// Address creation/editing form with mandatory Babol/Iran map pin picker (ADR 026 §4).

import { faDigits, h } from '../dom.js';
import { pinMap } from '../pinmap.js';
import { T, call, failure, latin } from './env.js';

const START = { lat: 36.5513, lng: 52.6790, zoom: 13 };
const CITY_PINS = [
  { name: 'بابل', lat: 36.5513, lng: 52.6790 },
  { name: 'ساری', lat: 36.5633, lng: 53.0601 },
  { name: 'تهران', lat: 35.6892, lng: 51.3890 },
  { name: 'رشت', lat: 37.2808, lng: 49.5832 },
  { name: 'اصفهان', lat: 32.6546, lng: 51.6680 },
  { name: 'مشهد', lat: 36.2605, lng: 59.6168 },
  { name: 'شیراز', lat: 29.5918, lng: 52.5837 },
];

const reqLabel = (/** @type {string} */ text) => [text, h('span', { class: 'co-req', 'aria-hidden': 'true' }, '*')];

function buildPinBox(
  /** @type {any} */ existing,
  /** @type {HTMLInputElement} */ city,
  /** @type {(at: { lat: number, lng: number }) => void} */ onPin,
) {
  const status = h('p', { class: 'co-pin-status', role: 'status' }, existing?.has_pin ? T.pinKept : '');
  const pinBox = h('div', { class: 'co-pin' });
  const map = pinMap({
    ...START,
    onMove: (at) => {
      onPin(at);
      pinBox.classList.remove('is-invalid');
      status.textContent = T.pinPicked;
    },
  });
  const locate = h('button', {
    class: 'btn btn-pill btn-dark btn-small',
    type: 'button',
    onclick: () => {
      if (!navigator.geolocation) {
        status.textContent = T.noLocation;
        return;
      }
      status.textContent = T.locating;
      navigator.geolocation.getCurrentPosition(
        (where) => {
          map.goTo(where.coords.latitude, where.coords.longitude, 17);
          status.textContent = T.located(faDigits(Math.round(where.coords.accuracy)));
        },
        () => { status.textContent = T.noLocation; },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
      );
    },
  }, T.myLocation);
  const confirmCenter = h('button', { class: 'btn btn-pill btn-quiet-dark btn-small', type: 'button', onclick: () => map.confirm() }, T.confirmPin);
  const cityChips = h(
    'div',
    { class: 'co-city-chips' },
    CITY_PINS.map((c) => h('button', {
      type: 'button',
      class: 'co-city-chip',
      onclick: () => {
        map.goTo(c.lat, c.lng, 13);
        if (!city.value.trim()) city.value = c.name;
      },
    }, c.name)),
  );
  pinBox.replaceChildren(h('strong', null, ...reqLabel(T.pinTitle)), h('small', { class: 'muted' }, T.pinBody), cityChips, map.node, h('div', { class: 'co-pin-actions' }, locate, confirmCenter), status);
  return pinBox;
}

/**
 * @param {any} me @param {any | null} existing @param {{ city: string, address: string } | null} typed
 * @param {(items: any[], id: string | null, advance: boolean) => void} saved @param {(() => void) | null} cancel
 * @param {{ requirePin?: () => boolean }} [_opts]
 */
export function addressForm(me, existing, typed, saved, cancel, _opts) {
  const field = (/** @type {string} */ label, /** @type {string} */ value, /** @type {Record<string, string>} */ attrs = {}) =>
    /** @type {HTMLInputElement} */ (h('input', { class: 'w-input', value, required: '', 'aria-label': label, ...attrs }));
  const profileAddress = String(me.shop.address ?? '').trim();
  const sep = profileAddress.indexOf('، ');
  const profileCity = sep > 0 ? profileAddress.slice(0, sep) : '';
  const profileLine = sep > 0 ? profileAddress.slice(sep + 2) : profileAddress;

  const title = field(T.title, existing?.title ?? (me.account_kind === 'shop' ? (me.shop.name ?? '') : ''), { maxlength: '40', placeholder: T.titlePlaceholder });
  const recipient = field(T.recipient, existing?.recipient ?? me.shop.owner_name ?? me.shop.name ?? '', { maxlength: '80', autocomplete: 'name' });
  const phone = field(T.recipientPhone, existing?.phone ?? me.shop.phone ?? '', { maxlength: '14', dir: 'ltr', inputmode: 'numeric', autocomplete: 'tel' });
  const city = field(T.addressCity, existing?.city ?? typed?.city ?? profileCity, { maxlength: '60', autocomplete: 'address-level2' });
  const line = /** @type {HTMLTextAreaElement} */ (h('textarea', { class: 'w-input', rows: '2', maxlength: '300', required: '', placeholder: T.linePlaceholder, autocomplete: 'street-address', 'aria-label': T.line }));
  line.value = existing?.line ?? typed?.address ?? profileLine;
  const postal = field(T.postalCode, existing?.postal_code ?? '', { maxlength: '14', dir: 'ltr', inputmode: 'numeric', autocomplete: 'postal-code' });

  /** @type {{ lat: number, lng: number } | null} */
  let pin = null;
  let submitting = false;
  const pinBox = buildPinBox(existing, city, (at) => { pin = at; });
  const err = h('p', { class: 'w-error', role: 'alert' });
  const saveBtn = /** @type {HTMLButtonElement} */ (h('button', { class: 'btn btn-pill btn-dark w-go', type: 'submit' }, T.saveAddress));
  const controls = [title, recipient, phone, city, line, postal];
  for (const el of controls) el.addEventListener('input', () => el.classList.remove('is-invalid'));

  const failField = (/** @type {HTMLElement} */ target, /** @type {string} */ msg) => {
    target.classList.add('is-invalid');
    err.textContent = msg;
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if ('focus' in target && typeof target.focus === 'function') target.focus();
  };

  function readPayload() {
    const cleanPhone = latin(phone.value).replace(/[\s\-–—_]/g, '').replace(/^(\+98|0098)/, '0');
    const cleanPostal = latin(postal.value).replace(/[\s\-–—_]/g, '');
    /** @type {[HTMLInputElement | HTMLTextAreaElement, string, string][]} */
    const reqs = [[title, title.value.trim(), T.title], [recipient, recipient.value.trim(), T.recipient], [phone, cleanPhone, T.recipientPhone], [city, city.value.trim(), T.addressCity], [line, line.value.trim(), T.line], [postal, cleanPostal, T.postalCode]];
    for (const [el, val, label] of reqs) {
      if (!val) { failField(el, T.missingField(label)); return null; }
    }
    if (!/^09\d{9}$/.test(cleanPhone)) { failField(phone, T.phoneInvalid); return null; }
    if (!/^\d{10}$/.test(cleanPostal)) { failField(postal, T.postalInvalid); return null; }
    if (!pin && !existing?.has_pin) { failField(pinBox, T.pinRequiredForFreight); return null; }
    return {
      ...(existing ? { id: existing.id } : {}),
      title: title.value.trim(), recipient: recipient.value.trim(), phone: cleanPhone,
      city: city.value.trim(), line: line.value.trim(), postal_code: cleanPostal,
      ...(pin ? { latitude: pin.lat, longitude: pin.lng } : {}),
    };
  }

  async function submit(advance = false) {
    if (submitting) return;
    err.textContent = '';
    pinBox.classList.remove('is-invalid');
    for (const el of controls) el.classList.remove('is-invalid');
    const body = readPayload();
    if (!body) return;
    submitting = true;
    saveBtn.disabled = true;
    saveBtn.textContent = T.saving;
    try {
      if (me.account_kind === 'personal' && me.profile_complete === false) {
        const savedProfile = await call('/customer/profile', { full_name: body.recipient, city: body.city, address: body.line });
        me.shop = { ...me.shop, ...(savedProfile?.shop ?? {}) };
        me.profile_complete = true;
      }
      const before = new Set((await call('/customer/addresses')).items.map((/** @type {any} */ a) => a.id));
      const answer = await call('/customer/addresses', body);
      const added = answer.items.find((/** @type {any} */ a) => !before.has(a.id));
      saved(answer.items, existing?.id ?? added?.id ?? null, advance);
    } catch (e) {
      err.textContent = failure(e).message;
      err.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } finally {
      submitting = false;
      saveBtn.disabled = false;
      saveBtn.textContent = T.saveAddress;
    }
  }

  const form = h(
    'form',
    { class: 'w-form co-address-form', novalidate: '', onsubmit: (/** @type {Event} */ e) => { e.preventDefault(); submit(false); } },
    h('h3', null, existing ? T.editAddress : T.newAddress),
    h('small', { class: 'muted' }, T.allRequiredNote),
    h('div', { class: 'w-grid' }, h('label', { class: 'w-field' }, h('span', null, ...reqLabel(T.title)), title), h('label', { class: 'w-field' }, h('span', null, ...reqLabel(T.recipient)), recipient)),
    h('div', { class: 'w-grid' }, h('label', { class: 'w-field' }, h('span', null, ...reqLabel(T.recipientPhone)), phone), h('label', { class: 'w-field' }, h('span', null, ...reqLabel(T.addressCity)), city)),
    h('label', { class: 'w-field' }, h('span', null, ...reqLabel(T.line)), line),
    h('label', { class: 'w-field' }, h('span', null, ...reqLabel(T.postalCode)), postal),
    pinBox,
    err,
    h('div', { class: 'co-actions' }, saveBtn, cancel ? h('button', { class: 'btn btn-pill btn-quiet-dark', type: 'button', onclick: cancel }, T.cancel) : null),
  );
  return { node: form, submit, pinBox };
}
