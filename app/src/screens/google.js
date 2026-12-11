// @ts-check
// Signing in with a Google account (ADR 030). Google is left and come back to, so
// what this browser was doing waits in the tab (core/store.js): a random value the
// return must bring back, and whether the customer was signing in or linking.

import { keepGoogleTrip, takeGoogleTrip } from '../core/store.js';
import { S } from '../strings.js';

const GOOGLE = 'https://accounts.google.com/';

/** Leaves for Google. @param {import('../api/client.js').Client} api @param {'login' | 'link'} intent */
export async function leaveForGoogle(api, intent) {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const nonce = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  keepGoogleTrip({ nonce, intent });
  const { url } = await api.googleStart(nonce);
  if (!url.startsWith(GOOGLE)) throw new Error('not Google');
  location.assign(url);
}

/**
 * Comes back from Google: signs in or links, and says where to go next.
 * @param {import('../api/client.js').Client} api
 * @param {URLSearchParams} query
 * @param {(session: { token: string, phone: string }) => void} signIn
 * @returns {Promise<{ next: string, notice: string | null }>}
 */
export async function backFromGoogle(api, query, signIn) {
  const left = takeGoogleTrip();
  const ticket = query.get('ticket');
  if (!ticket || !left.nonce || query.get('state') !== left.nonce) return { next: '#/home', notice: S.google.failed };
  try {
    if (left.intent === 'link') {
      await api.googleLink(ticket);
      return { next: '#/settings', notice: S.google.linked };
    }
    const activated = await api.googleVerify(ticket, S.activate.deviceLabel);
    signIn({ token: activated.session_token, phone: activated.shop.phone ?? '' });
    return { next: '#/more', notice: null };
  } catch (failure) {
    const words = /** @type {{ messageFa?: string }} */ (failure).messageFa;
    return { next: left.intent === 'link' ? '#/settings' : '#/home', notice: words ?? S.google.failed };
  }
}
