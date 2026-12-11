// @ts-check
// The one deployment setting of the portal.
//
// `apiBase` is where the customer API of docs/05-customer-api-contract.md is
// served, e.g. '/api/v1' when the server hosts this folder itself. While it is
// null there is no server: the portal talks to `api/mock_server.js`, a fake one
// living in the page, and says so on screen. Nothing else in src/ knows which
// of the two is answering.

export const config = Object.freeze({
  /** @type {string | null} */
  apiBase: null,
  appVersion: '0.2.0',
});
