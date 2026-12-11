// @ts-check
// «امتیاز من» (ADR 027 §4): what good habits earned, and what it buys. The server
// counts it all from the books; the buyer types nothing. Rewards are discount
// codes of their own, used in the checkout like any other code.

import { ApiError } from '../api/errors.js';
import { h, toast } from '../core/dom.js';
import { faDigits } from '../core/money.js';
import { formatDay } from '../core/jalali.js';
import { S } from '../strings.js';
import { amount, card, dateOf } from './parts.js';
import { progress } from './level.js';

const P = S.points;

const number = (/** @type {number} */ value) => faDigits(value.toLocaleString('en-US').replace(/,/g, '٬'));

/** A word by its key; a key the portal does not know reads as nothing. */
function wordOf(/** @type {Record<string, string>} */ words, /** @type {string} */ key) {
  return Object.hasOwn(words, key) ? words[key] : null;
}

/** @type {import('./parts.js').Screen} */
export const points = {
  title: P.title,
  tab: 'more',
  back: '#/more',
  async render(ctx) {
    let data = await ctx.api.points();
    const root = h('div', { class: 'stack' });

    /** Runs a press that answers with the new state; the failure's words go to a toast. */
    const press = async (/** @type {Event} */ event, /** @type {() => Promise<typeof data>} */ run, /** @type {string} */ done) => {
      const button = /** @type {HTMLButtonElement} */ (event.currentTarget);
      button.disabled = true;
      try {
        data = await run();
        toast(done);
        draw();
      } catch (failure) {
        toast(failure instanceof ApiError && failure.messageFa ? failure.messageFa : S.app.failed);
        button.disabled = false;
      }
    };

    const draw = () => {
      const head = h(
        'section',
        { class: 'card level-card' },
        h('small', null, P.balance),
        h('strong', { class: 'level-name' }, `${number(data.balance)} ${P.unit}`),
        data.multiplier_percent > 100 ? h('span', { class: 'chip chip-good' }, P.multiplier(faDigits(String(data.multiplier_percent / 100).replace('.', '٫')))) : null,
        data.lapses_on && data.lapsing ? h('small', { class: 'level-keep' }, P.lapses(number(data.lapsing), faDigits(formatDay(data.lapses_on)))) : null,
        data.paused_until ? h('small', { class: 'level-keep' }, P.paused(faDigits(formatDay(data.paused_until)))) : null,
      );

      const codes = data.codes.filter((code) => !code.used);
      const yours = codes.length
        ? card(
            P.codesTitle,
            ...codes.map((code) =>
              h(
                'div',
                { class: 'perk points-code' },
                h('bdi', { class: 'num', dir: 'ltr' }, code.code),
                h('small', null, P.codeNote(faDigits(formatDay(code.ends_on)))),
                h('span', { class: 'pair' }, h('span', null, P.off), amount(ctx, code.amount)),
                h('span', { class: 'pair' }, h('span', null, P.minimum), amount(ctx, code.min_total)),
                h(
                  'button',
                  {
                    class: 'btn',
                    type: 'button',
                    onclick: async () => {
                      try {
                        await navigator.clipboard.writeText(code.code);
                        toast(P.copied);
                      } catch {
                        toast(code.code);
                      }
                    },
                  },
                  P.copy,
                ),
              ),
            ),
          )
        : null;

      const rewards = card(
        P.rewardsTitle,
        ...data.rewards.map((reward) =>
          h(
            'div',
            { class: 'perk' },
            h('span', { class: 'pair' }, h('strong', null, P.cost(number(reward.points))), amount(ctx, reward.amount)),
            h('span', { class: 'pair' }, h('small', null, P.minimum), amount(ctx, reward.min_total)),
            h(
              'button',
              {
                class: 'btn btn-primary',
                type: 'button',
                disabled: data.balance < reward.points,
                onclick: (/** @type {Event} */ event) => press(event, () => ctx.api.redeemPoints(reward.id), P.redeemed),
              },
              data.balance < reward.points ? P.short(number(reward.points - data.balance)) : P.redeem,
            ),
          ),
        ),
      );

      const missions = card(
        P.missionsTitle,
        ...data.missions
          .filter((mission) => wordOf(P.missions, mission.id))
          .map((mission) =>
            h(
              'div',
              { class: 'perk' },
              h('span', { class: 'pair' }, h('strong', null, wordOf(P.missions, mission.id)), h('small', null, `+${number(mission.points)}`)),
              progress(mission.done, mission.need),
              mission.ready
                ? h(
                    'button',
                    {
                      class: 'btn btn-primary',
                      type: 'button',
                      onclick: (/** @type {Event} */ event) => press(event, () => ctx.api.claimMission(mission.id), P.claimed),
                    },
                    P.claim,
                  )
                : h('small', null, P.progress(faDigits(mission.done), faDigits(mission.need))),
            ),
          ),
      );

      const habits = card(
        P.habitsTitle,
        ...data.habits
          .filter((habit) => wordOf(P.habits, habit.kind))
          .map((habit) => h('div', { class: 'pair' }, h('span', null, wordOf(P.habits, habit.kind)), h('strong', null, `+${number(habit.points)}`))),
        h('small', null, P.habitsNote),
      );

      const history = card(
        P.historyTitle,
        ...(data.history.length
          ? data.history.map((row) =>
              h(
                'div',
                { class: 'pair' },
                h('span', null, wordOf(P.kinds, row.kind) ?? P.kinds.other, h('small', null, ` · ${dateOf(row.created_at)}`)),
                h('strong', { class: row.points < 0 ? 'points-minus' : 'points-plus' }, `${row.points < 0 ? '−' : '+'}${number(Math.abs(row.points))}`),
              ),
            )
          : [h('p', null, P.historyEmpty)]),
      );

      root.replaceChildren(head, ...(yours ? [yours] : []), rewards, missions, habits, history);
    };
    draw();
    return root;
  },
};
