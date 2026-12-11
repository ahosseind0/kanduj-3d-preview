// @ts-check
// A guess at which avatar suits a first name. It decides a picture and nothing
// else; a name not listed, or one used by both, gets the neutral picture.

import { S } from '../strings.js';

const { men, women } = S.names;
const MEN = new Set(men.split(' '));
const WOMEN = new Set(women.split(' '));

/** @returns {'man' | 'woman' | 'person'} */
export function avatarOf(/** @type {string | null | undefined} */ fullName) {
  const words = (fullName ?? '').replace(/[\u064A\u0649]/g, '\u06CC').replace(/\u0643/g, '\u06A9').trim().split(/\s+/);
  if (words[0] === S.names.lady) return 'woman';
  const first = words[0] === S.names.sir ? words[1] : words[0];
  if (MEN.has(first)) return 'man';
  if (WOMEN.has(first)) return 'woman';
  return 'person';
}
