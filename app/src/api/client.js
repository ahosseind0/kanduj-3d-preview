// @ts-check
// The portal's whole view of the server: one method per endpoint of
// docs/05-customer-api-contract.md, each answer rebuilt through its allowlist
// model. A transport carries the bytes; this file does not know whether it is
// `http_transport.js` or the fake server.

import * as M from './models.js';

/**
 * @typedef {{ method: 'GET' | 'POST', path: string, body?: unknown, token: string | null }} Call
 * @typedef {{ request(call: Call): Promise<unknown> }} Transport
 */

/**
 * @param {Transport} transport
 * @param {() => string | null} token
 */
export function createClient(transport, token) {
  /**
   * @template T
   * @param {'GET' | 'POST'} method
   * @param {string} path
   * @param {M.Parser<T> | null} model
   * @param {unknown} [body]
   * @returns {Promise<T>}
   */
  async function call(method, path, model, body) {
    const raw = await transport.request({ method, path, body, token: token() });
    return model ? model(raw, '$') : /** @type {T} */ (undefined);
  }

  const query = (/** @type {Record<string, string>} */ params) => new URLSearchParams(params).toString();
  const id = encodeURIComponent;

  return {
    requestCode: (/** @type {string} */ phone) =>
      call('POST', '/customer/auth/code/request', M.CodeRequested, { phone }),

    verifyCode: (/** @type {string} */ phone, /** @type {string} */ code, /** @type {string} */ deviceLabel) =>
      call('POST', '/customer/auth/code/verify', M.Activated, { phone, code, device_label: deviceLabel }),

    logout: () => call('POST', '/customer/auth/logout', null),

    googleOptions: () => call('GET', '/customer/auth/google/options', M.GoogleOptions),

    googleStart: (/** @type {string} */ nonce) => call('POST', '/customer/auth/google/start', M.GoogleStart, { nonce }),

    googleVerify: (/** @type {string} */ ticket, /** @type {string} */ deviceLabel) =>
      call('POST', '/customer/auth/google/verify', M.Activated, { ticket, device_label: deviceLabel }),

    google: () => call('GET', '/customer/google', M.GoogleState),

    googleLink: (/** @type {string} */ ticket) => call('POST', '/customer/google/link', M.GoogleState, { ticket }),

    googleUnlink: () => call('POST', '/customer/google/unlink', null),

    me: () => call('GET', '/customer/me', M.Me),

    /** @param {{ full_name: string, city: string, address: string, shop_name: string }} details */
    saveProfile: (details) => call('POST', '/customer/profile', M.ProfileSaved, details),

    home: () => call('GET', '/customer/home', M.Home),

    statement: (/** @type {string} */ from, /** @type {string} */ to) =>
      call('GET', `/customer/statement?${query({ from, to })}`, M.Statement),

    document: (/** @type {string} */ transactionId) =>
      call('GET', `/customer/transactions/${id(transactionId)}`, M.Document),

    /** @param {string} transactionId @param {'confirmed' | 'objected'} state @param {string | null} reason */
    acknowledge: (transactionId, state, reason) =>
      call('POST', `/customer/transactions/${id(transactionId)}/acknowledgement`, M.Document, { state, reason }),

    checks: () => call('GET', '/customer/checks', M.CheckList),

    catalogue: () => call('GET', '/customer/catalogue', M.Catalogue),

    orders: () => call('GET', '/customer/orders', M.OrderList),

    /** @param {{ id: string, note: string | null, items: { product_id: string, quantity_milli: number }[] }} order */
    createOrder: (order) => call('POST', '/customer/orders', M.Order, order),

    cancelOrder: (/** @type {string} */ orderId) =>
      call('POST', `/customer/orders/${id(orderId)}/cancel`, M.Order),

    payOrder: (/** @type {string} */ orderId) =>
      call('POST', `/customer/orders/${id(orderId)}/pay`, M.PaymentStart, {}),

    addresses: () => call('GET', '/customer/addresses', M.AddressList),

    /**
     * Adds one, or changes one when `id` is sent. A pin is written, never read back:
     * `latitude` and `longitude` replace it, `clear_pin` removes it, neither keeps it.
     * @param {{ id?: string, title: string, recipient: string, phone: string, city: string, line: string,
     *   postal_code: string, latitude?: number, longitude?: number, clear_pin?: boolean }} address
     */
    saveAddress: (address) => call('POST', '/customer/addresses', M.AddressList, address),

    defaultAddress: (/** @type {string} */ addressId) =>
      call('POST', `/customer/addresses/${id(addressId)}/default`, M.AddressList),

    deleteAddress: (/** @type {string} */ addressId) =>
      call('POST', `/customer/addresses/${id(addressId)}/delete`, M.AddressList),

    notifications: () => call('GET', '/customer/notifications', M.NotificationList),

    markNotificationsRead: () => call('POST', '/customer/notifications/read', null),

    messages: () => call('GET', '/customer/messages', M.MessageList),

    /** @param {{ id: string, subject: string, body: string }} message */
    sendMessage: (message) => call('POST', '/customer/messages', M.Message, message),

    dashboard: (/** @type {string} */ from, /** @type {string} */ to) =>
      call('GET', `/customer/dashboard?${query({ from, to })}`, M.Dashboard),

    level: () => call('GET', '/customer/level', M.Level),

    requestSpecial: () => call('POST', '/customer/level/request', M.Level, {}),

    points: () => call('GET', '/customer/points', M.Points),

    redeemPoints: (/** @type {string} */ id) => call('POST', `/customer/points/rewards/${encodeURIComponent(id)}`, M.Points, {}),

    claimMission: (/** @type {string} */ id) => call('POST', `/customer/points/missions/${encodeURIComponent(id)}`, M.Points, {}),
  };
}

/** @typedef {ReturnType<typeof createClient>} Client */
