// @ts-check
// Jalali dates, for display only (D1.4). The wire and every comparison stay
// Gregorian. A day is a day in Iran: instants are read at +03:30, which has been
// the whole year's offset since daylight saving was dropped in 2022, so the
// portal shows the same date on a phone set to any timezone.

const TEHRAN_OFFSET_MS = 210 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * @typedef {{ year: number, month: number, day: number }} JalaliDate
 * @typedef {{ year: number, month: number }} JalaliMonth
 */

/** @returns {JalaliDate} */
export function toJalali(/** @type {number} */ gy, /** @type {number} */ gm, /** @type {number} */ gd) {
  const cumulative = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) +
    gd +
    cumulative[gm - 1];
  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  return days < 186
    ? { year: jy, month: 1 + Math.floor(days / 31), day: 1 + (days % 31) }
    : { year: jy, month: 7 + Math.floor((days - 186) / 30), day: 1 + ((days - 186) % 30) };
}

/** @returns {{ year: number, month: number, day: number }} Gregorian */
export function toGregorian(/** @type {number} */ jy, /** @type {number} */ jm, /** @type {number} */ jd) {
  const y = jy + 1595;
  let days =
    -355668 +
    365 * y +
    Math.floor(y / 33) * 8 +
    Math.floor(((y % 33) + 3) / 4) +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    days -= 1;
    gy += 100 * Math.floor(days / 36524);
    days %= 36524;
    if (days >= 365) days += 1;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const leap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
  const lengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  while (gm < 12 && gd > lengths[gm]) {
    gd -= lengths[gm];
    gm += 1;
  }
  return { year: gy, month: gm + 1, day: gd };
}

const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');

/** `YYYY-MM-DD` of a Gregorian date. */
function isoDate(/** @type {{ year: number, month: number, day: number }} */ g) {
  return `${g.year}-${pad(g.month)}-${pad(g.day)}`;
}

/** The calendar day in Iran of an instant, as `YYYY-MM-DD` Gregorian. */
export function tehranDay(/** @type {string | Date} */ instant) {
  const ms = (instant instanceof Date ? instant : new Date(instant)).getTime();
  if (Number.isNaN(ms)) throw new RangeError(`not an instant: ${instant}`);
  return new Date(ms + TEHRAN_OFFSET_MS).toISOString().slice(0, 10);
}

/** @returns {JalaliDate} of a `YYYY-MM-DD` Gregorian day. */
export function jalaliOfDay(/** @type {string} */ day) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) throw new RangeError(`not a day: ${day}`);
  return toJalali(Number(match[1]), Number(match[2]), Number(match[3]));
}

/** `1405/05/29` (Latin digits; the caller turns them Persian). */
export function formatJalali(/** @type {JalaliDate} */ j) {
  return `${j.year}/${pad(j.month)}/${pad(j.day)}`;
}

/** A `YYYY-MM-DD` day as `1405/05/29`. */
export function formatDay(/** @type {string} */ day) {
  return formatJalali(jalaliOfDay(day));
}

/** An instant as the Jalali day it fell on in Iran. */
export function formatInstantDay(/** @type {string} */ instant) {
  return formatDay(tehranDay(instant));
}

/** `14:05` in Iran. */
export function formatInstantTime(/** @type {string} */ instant) {
  return new Date(new Date(instant).getTime() + TEHRAN_OFFSET_MS).toISOString().slice(11, 16);
}

/** @returns {JalaliMonth} the month an instant falls in. */
export function monthOf(/** @type {string | Date} */ instant) {
  const j = jalaliOfDay(tehranDay(instant));
  return { year: j.year, month: j.month };
}

/** @returns {JalaliMonth} */
export function shiftMonth(/** @type {JalaliMonth} */ m, /** @type {number} */ by) {
  const index = m.year * 12 + (m.month - 1) + by;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function compareMonths(/** @type {JalaliMonth} */ a, /** @type {JalaliMonth} */ b) {
  return a.year * 12 + a.month - (b.year * 12 + b.month);
}

/**
 * The first and last day of a Jalali month as Gregorian `YYYY-MM-DD`, both
 * inclusive — the `from` and `to` of a statement request.
 */
export function monthRange(/** @type {JalaliMonth} */ m) {
  const first = toGregorian(m.year, m.month, 1);
  const next = shiftMonth(m, 1);
  const afterLast = toGregorian(next.year, next.month, 1);
  const lastMs = Date.UTC(afterLast.year, afterLast.month - 1, afterLast.day) - DAY_MS;
  return { from: isoDate(first), to: new Date(lastMs).toISOString().slice(0, 10) };
}

/** First day of a Jalali year to the given day, for year-to-date figures. */
export function yearStart(/** @type {number} */ jalaliYear) {
  return isoDate(toGregorian(jalaliYear, 1, 1));
}

/** Whole days from one `YYYY-MM-DD` to another; negative when `to` is earlier. */
export function daysBetween(/** @type {string} */ from, /** @type {string} */ to) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}
