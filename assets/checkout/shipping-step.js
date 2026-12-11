// @ts-check
// Step 2 of checkout (/checkout/shipping): saved addresses, map pin enforcement, and post/freight selector.

import { faDigits, h } from '../dom.js';
import { PATHS, T, call, checkoutState, choice, failure, feeWords, keep } from './env.js';
import { goneNotes, priced, summary, thumb } from './chrome.js';
import { account, previewAccountBar, signIn } from './auth-step.js';
import { addressForm } from './address-form.js';

function addressCard(/** @type {any} */ a, /** @type {boolean} */ active, /** @type {() => void} */ onPick, /** @type {() => void} */ onEdit) {
  return h(
    'div',
    { class: `co-choice${active ? ' is-on' : ''}` },
    h(
      'button',
      { class: 'co-choice-pick', type: 'button', role: 'radio', 'aria-checked': String(active), onclick: onPick },
      h('span', { class: 'co-radio', 'aria-hidden': 'true' }),
      h(
        'span',
        { class: 'co-choice-text' },
        h('strong', null, a.title, a.is_default ? h('span', { class: 'chip chip-muted' }, T.isDefault) : null),
        h('span', null, a.recipient, '، ', h('bdi', { dir: 'ltr', class: 'num' }, faDigits(a.phone))),
        h('small', { class: 'muted' }, `${a.city}، ${a.line}`),
        h('small', { class: a.has_pin ? 'co-pin-yes' : 'muted' }, a.has_pin ? T.pinSaved : T.noPin),
      ),
    ),
    h('button', { class: 'co-edit', type: 'button', onclick: onEdit }, T.edit),
  );
}

/** @param {{ first: any, picked: import('./env.js').Choice, wayHint: boolean, address: any, onPickWay: (w: 'post' | 'freight') => void, onNeedPin: () => void }} ctx */
function renderWaysContent({ first, picked, wayHint, address, onPickWay, onNeedPin }) {
  return [
    h('h2', { class: 'co-title' }, T.parcel),
    h(
      'div',
      { class: 'co-parcel' },
      first.lines.map((/** @type {any} */ line) =>
        h('span', { class: 'co-parcel-item', title: line.name }, thumb(first.quote?.items.find((/** @type {any} */ i) => i.product_id === line.id), line), h('span', { class: 'co-count' }, `×${faDigits(line.n)}`)),
      ),
      h('small', { class: 'muted' }, T.items(faDigits(first.lines.length))),
    ),
    h('h2', { class: 'co-title' }, T.wayTitle),
    h(
      'div',
      { class: 'co-choices', role: 'radiogroup', 'aria-label': T.wayTitle },
      /** @type {const} */ (['post', 'freight']).map((way) =>
        h(
          'button',
          { class: `co-choice co-choice-pick${picked.shipping === way ? ' is-on' : ''}`, type: 'button', role: 'radio', 'aria-checked': String(picked.shipping === way), onclick: () => onPickWay(way) },
          h('span', { class: 'co-radio', 'aria-hidden': 'true' }),
          h('span', { class: 'co-choice-text' }, h('strong', null, T.ways[way].name), h('small', { class: 'muted' }, T.ways[way].note), h('small', { class: 'co-fee' }, feeWords(checkoutState.rates[way]))),
        ),
      ),
    ),
    wayHint && !picked.shipping ? h('p', { class: 'co-notice', role: 'alert' }, T.pickWayPrompt) : '',
    picked.shipping === 'freight' && address && !address.has_pin
      ? h('div', { class: 'co-notice' }, T.needPin, ' ', h('button', { class: 'btn btn-pill btn-dark btn-small', type: 'button', onclick: onNeedPin }, T.addPin))
      : '',
  ];
}

export async function shippingStep(/** @type {HTMLElement} */ main, /** @type {HTMLElement} */ side) {
  const first = await priced();
  if (!first.lines.length) {
    location.replace(PATHS[0]);
    return;
  }
  const again = () => shippingStep(main, side);
  side.replaceChildren(summary({ ...first, button: { label: T.pickAddress, busy: true } }));
  const me = await account(main, again);
  if (!me) return;

  /** @type {any[]} */
  let addresses = [];
  /** @type {any} */
  let editing = null;
  /** @type {{ node: HTMLElement, submit: (advance?: boolean) => Promise<void>, pinBox: HTMLElement } | null} */
  let activeForm = null;
  let wayHint = false;
  let picked = choice();

  const addressBox = h('section', { class: 'co-card', id: 'co-address' });
  const waysBox = h('section', { class: 'co-card', id: 'co-ways' });
  const selected = () => addresses.find((a) => a.id === picked.address_id) ?? null;

  function openPinEdit(/** @type {any} */ address) {
    editing = address;
    drawAll();
    activeForm?.pinBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function drawAddresses() {
    if (editing !== null || addresses.length === 0) {
      activeForm = addressForm(
        me,
        editing === 'new' ? null : editing,
        checkoutState.typed,
        (items, id, advance) => {
          addresses = items;
          editing = null;
          activeForm = null;
          if (id) { keep({ address_id: id }); picked = choice(); }
          drawAll();
          const addr = selected();
          if (advance && addr && picked.shipping && (picked.shipping !== 'freight' || addr.has_pin)) {
            location.assign(PATHS[2]);
            return;
          }
          if (!picked.shipping) {
            if (advance) { wayHint = true; drawWays(); }
            waysBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } else if (picked.shipping === 'freight' && addr && !addr.has_pin) {
            waysBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        },
        addresses.length ? () => { editing = null; activeForm = null; drawAll(); } : null,
        { requirePin: () => picked.shipping === 'freight' },
      );
      addressBox.replaceChildren(h('h2', { class: 'co-title' }, T.addressTitle), activeForm.node);
      return;
    }
    activeForm = null;
    addressBox.replaceChildren(
      h('h2', { class: 'co-title' }, T.addressTitle),
      h(
        'div',
        { class: 'co-choices', role: 'radiogroup', 'aria-label': T.addressTitle },
        addresses.map((a) =>
          addressCard(
            a,
            a.id === picked.address_id,
            () => { keep({ address_id: a.id }); picked = choice(); drawAll(); },
            () => { editing = a; drawAll(); },
          ),
        ),
      ),
      h('button', { class: 'btn btn-pill btn-quiet-dark co-add', type: 'button', onclick: () => { editing = 'new'; drawAll(); } }, `+ ${T.addAddress}`),
    );
  }

  function drawWays() {
    const address = selected();
    waysBox.classList.toggle('is-attn', wayHint && !picked.shipping);
    waysBox.replaceChildren(
      ...renderWaysContent({
        first,
        picked,
        wayHint,
        address,
        onPickWay: (way) => {
          keep({ shipping: way });
          picked = choice();
          wayHint = false;
          drawWays();
          drawSide();
        },
        onNeedPin: () => openPinEdit(address),
      }),
    );
  }

  function nextButton() {
    const address = selected();
    if (activeForm) return { label: picked.shipping ? T.saveAndPay : T.saveAndContinue, onclick: () => activeForm?.submit(true) };
    if (!address) return { label: T.pickAddress, onclick: () => addressBox.scrollIntoView({ behavior: 'smooth', block: 'start' }) };
    if (!picked.shipping) {
      return {
        label: T.pickWay,
        onclick: () => {
          wayHint = true;
          drawWays();
          waysBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
          /** @type {HTMLButtonElement | null} */ (waysBox.querySelector('.co-choice-pick'))?.focus();
        },
      };
    }
    if (!address.has_pin) return { label: T.addPin, onclick: () => openPinEdit(address) };
    return { label: T.toPayment, href: PATHS[2] };
  }

  const drawSide = () => side.replaceChildren(summary({ ...first, button: nextButton(), notes: [T.notPaidYet] }));
  const drawAll = () => { drawAddresses(); drawWays(); drawSide(); };

  try {
    addresses = (await call('/customer/addresses')).items;
  } catch (e) {
    if (failure(e).status === 401) { main.replaceChildren(signIn(again)); return; }
    main.replaceChildren(h('p', { class: 'co-notice' }, failure(e).message));
    return;
  }
  if (!addresses.some((a) => a.id === picked.address_id)) {
    const fallback = addresses.find((a) => a.is_default) ?? addresses[0];
    keep({ address_id: fallback?.id });
    picked = choice();
  }
  main.replaceChildren(previewAccountBar(me) ?? '', ...goneNotes(first.gone), addressBox, waysBox);
  drawAll();
}
