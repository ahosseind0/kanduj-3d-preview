// @ts-check
// Quantities are thousandths of the product's unit (`quantity_milli`). A pack and
// its size say how a quantity was made up and enter no arithmetic (ADR 009).

import { faDigits } from './money.js';

const DECIMAL = '٫';

/** 1500 → `۱٫۵`, 250 → `۰٫۲۵`, 20000 → `۲۰`. */
export function formatQuantity(/** @type {number} */ milli) {
  if (!Number.isSafeInteger(milli) || milli < 0) {
    throw new RangeError(`not a quantity: ${milli}`);
  }
  const whole = Math.trunc(milli / 1000);
  const fraction = String(milli % 1000).padStart(3, '0').replace(/0+$/, '');
  return faDigits(fraction ? `${whole}${DECIMAL}${fraction}` : String(whole));
}

/**
 * How many packs a quantity is, or null when it is not sold in packs or is not a
 * whole number of them.
 * @param {number} quantityMilli
 * @param {number | null} packContentMilli
 */
export function packCount(quantityMilli, packContentMilli) {
  if (!packContentMilli || packContentMilli <= 0) return null;
  return quantityMilli % packContentMilli === 0 ? quantityMilli / packContentMilli : null;
}

/**
 * Price of a quantity: `unitPrice × quantity`, rounded half up to a whole Rial,
 * in integers. BigInt because Rial × milli passes 2^53 for an ordinary order.
 */
export function priceOf(/** @type {number} */ unitPrice, /** @type {number} */ quantityMilli) {
  const product = BigInt(unitPrice) * BigInt(quantityMilli);
  return Number((product + 500n) / 1000n);
}
