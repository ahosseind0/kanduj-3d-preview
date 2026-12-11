// @ts-check
// The optional daily PIN (ADR 008 §6). It is a screen lock on this browser and
// nothing more: the session token is what the server trusts, and the PIN is a
// different secret that never leaves the device. Stored as a salted PBKDF2 hash.

const ITERATIONS = 120_000;

const toHex = (/** @type {ArrayBuffer | Uint8Array} */ buffer) =>
  Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');

const fromHex = (/** @type {string} */ hex) =>
  new Uint8Array((hex.match(/../g) ?? []).map((pair) => parseInt(pair, 16)));

export const isValidPin = (/** @type {string} */ pin) => /^\d{4}$/.test(pin);

async function derive(/** @type {string} */ pin, /** @type {Uint8Array} */ salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: /** @type {BufferSource} */ (salt), iterations: ITERATIONS },
    key,
    256,
  );
  return toHex(bits);
}

/** @returns {Promise<{ salt: string, hash: string }>} what to keep. */
export async function hashPin(/** @type {string} */ pin) {
  if (!isValidPin(pin)) throw new RangeError('a PIN is four digits');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: toHex(salt), hash: await derive(pin, salt) };
}

export async function verifyPin(
  /** @type {string} */ pin,
  /** @type {{ salt: string, hash: string }} */ stored,
) {
  if (!isValidPin(pin)) return false;
  const hash = await derive(pin, fromHex(stored.salt));
  let diff = hash.length ^ stored.hash.length;
  for (let i = 0; i < hash.length; i += 1) {
    diff |= hash.charCodeAt(i) ^ (stored.hash.charCodeAt(i) || 0);
  }
  return diff === 0;
}
