// @ts-check
// «سطح من» (ADR 027 §3): the buyer's place on the ladder, earned by kilos, not
// bought. The pattern is DigiPay's subscription page — a chip per tier, the
// tier's card, what it gives — with a bar to the next tier in place of a price.
// «ویژه» is not a tier: only the owner gives it, so here it can only be asked for.

import { h } from '../core/dom.js';
import { faDigits } from '../core/money.js';
import { formatDay } from '../core/jalali.js';
import { S } from '../strings.js';
import { card } from './parts.js';

const L = S.level;

/** The tier's Persian name; a name the portal does not know reads as none. */
export function tierName(/** @type {string} */ name) {
  const names = /** @type {Record<string, string>} */ (L.tiers);
  return Object.hasOwn(names, name) ? names[name] : L.none;
}

/** A thin bar from 0 to `of`. */
export function progress(/** @type {number} */ value, /** @type {number} */ of) {
  const bar = h('div', { class: 'meter plain level-meter' }, h('span'));
  /** @type {HTMLElement} */ (bar.firstChild).style.width = `${of > 0 ? Math.min(100, Math.round((value * 100) / of)) : 100}%`;
  return bar;
}

const kg = (/** @type {number} */ value) => `${faDigits(value.toLocaleString('en-US').replace(/,/g, '٬'))} ${L.kg}`;

/** @type {import('./parts.js').Screen} */
export const level = {
  title: L.title,
  tab: 'more',
  back: '#/more',
  async render(ctx) {
    let data = await ctx.api.level();
    const root = h('div', { class: 'stack' });

    const draw = () => {
      const current = data.tiers.findIndex((tier) => tier.name === data.tier) + 1;
      const chips = h(
        'div',
        { class: 'level-chips', role: 'list' },
        h('span', { class: `level-chip${current === 0 ? ' on' : ''}`, role: 'listitem' }, L.none),
        ...data.tiers.map((tier, index) =>
          h('span', { class: `level-chip${index + 1 === current ? ' on' : ''}`, role: 'listitem' }, tierName(tier.name)),
        ),
      );

      const head = h(
        'section',
        { class: 'card level-card' },
        h('small', null, L.yourTier),
        h('strong', { class: 'level-name' }, current ? tierName(data.tier) : L.none),
        data.is_special ? h('span', { class: 'chip chip-good' }, L.special) : null,
        h('div', { class: 'pair' }, h('span', null, L.bought(faDigits(data.window_months))), h('strong', null, kg(data.kg))),
        data.next_tier && data.next_from_kg !== null
          ? [
              progress(data.kg, data.next_from_kg),
              h('small', null, L.toNext(kg(Math.max(0, data.next_from_kg - data.kg)), tierName(data.next_tier))),
            ]
          : h('small', null, L.top),
        data.keep_by ? h('small', { class: 'level-keep' }, L.keepBy(tierName(data.tier), faDigits(formatDay(data.keep_by)))) : null,
        current === 0 && data.kg === 0 ? h('small', null, L.emptyNote) : null,
      );

      const perks = card(
        L.perksTitle,
        ...data.tiers.map((tier, index) =>
          h(
            'div',
            { class: `perk${index + 1 <= current ? ' have' : ''}` },
            h('strong', null, tierName(tier.name), h('small', null, ` · ${L.from} ${kg(tier.from_kg)}`)),
            h('small', null, L.early(faDigits(tier.early_hours))),
            h('small', null, L.points[index] ?? ''),
          ),
        ),
      );

      const how = card(L.howTitle, ...L.how.map((line) => h('p', { class: 'perk-line' }, line)));

      const ask = data.is_special
        ? card(L.specialTitle, h('p', null, L.specialHave))
        : card(
            L.specialTitle,
            h('p', null, L.specialWhat),
            data.request === 'new'
              ? h('p', { class: 'level-pending' }, L.pending)
              : h(
                  'button',
                  {
                    class: 'btn btn-primary',
                    type: 'button',
                    onclick: async (/** @type {Event} */ event) => {
                      const button = /** @type {HTMLButtonElement} */ (event.currentTarget);
                      button.disabled = true;
                      try {
                        data = await ctx.api.requestSpecial();
                        draw();
                      } finally {
                        button.disabled = false;
                      }
                    },
                  },
                  L.ask,
                ),
          );

      root.replaceChildren(chips, head, perks, how, ask);
    };
    draw();
    return root;
  },
};
