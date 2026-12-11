// @ts-check
// Money and digit display. Amounts are integer Rial everywhere (D2.1); Toman is
// a way of showing them and nothing else (ADR 010 §4). The portal never takes a
// money input, so there is no parser here.

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const GROUP = '٬';
const DECIMAL = '٫';

/** Latin digits to Persian. Everything else passes through. */
export function faDigits(/** @type {string | number} */ text) {
  return String(text).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}

/** Persian and Arabic-Indic digits to Latin, for what a customer types. */
export function latinDigits(/** @type {string} */ text) {
  return text
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

function assertInt(/** @type {number} */ value) {
  if (!Number.isSafeInteger(value)) {
    throw new TypeError(`money must be a safe integer, got ${value}`);
  }
}

/** A non-negative integer, grouped in threes, Persian digits. */
export function groupInt(/** @type {number} */ value) {
  assertInt(value);
  if (value < 0) throw new RangeError('groupInt takes a magnitude');
  return faDigits(String(value).replace(/\B(?=(\d{3})+(?!\d))/g, GROUP));
}

/**
 * The magnitude of an amount, without sign or unit: `۱٬۲۳۴٬۵۶۷`. In Toman an
 * amount that is not a whole Toman keeps its one decimal rather than rounding —
 * a figure on a statement must add up.
 * @param {number} rial
 * @param {{ toman?: boolean }} [options]
 */
export function formatAmount(rial, options = {}) {
  assertInt(rial);
  const magnitude = Math.abs(rial);
  if (!options.toman) return groupInt(magnitude);
  const whole = Math.trunc(magnitude / 10);
  const rest = magnitude % 10;
  return rest === 0 ? groupInt(whole) : `${groupInt(whole)}${DECIMAL}${faDigits(rest)}`;
}

/** Which way an account stands. Positive means the shop owes (DEFAULTS). */
export function balanceSide(/** @type {number} */ rial) {
  assertInt(rial);
  return rial > 0 ? 'debtor' : rial < 0 ? 'creditor' : 'settled';
}

/**
 * Whole percent of `part` in `whole`, rounded half up, integer arithmetic only.
 * Zero when there is no whole to be a part of.
 */
export function percentOf(/** @type {number} */ part, /** @type {number} */ whole) {
  assertInt(part);
  assertInt(whole);
  if (whole <= 0 || part <= 0) return 0;
  return Math.floor((part * 200 + whole) / (whole * 2));
}
