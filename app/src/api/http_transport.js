// @ts-check
// The real transport: fetch against the server, with the headers and the error
// envelope of the contract.

import { ApiError, NetworkError } from './errors.js';

const TIMEOUT_MS = 15_000;

/**
 * @param {string} base e.g. `/api/v1`
 * @param {string} appVersion
 * @returns {import('./client.js').Transport}
 */
export function httpTransport(base, appVersion) {
  return {
    async request({ method, path, body, token }) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
      /** @type {Response} */
      let response;
      try {
        response = await fetch(`${base}${path}`, {
          method,
          signal: controller.signal,
          cache: 'no-store',
          credentials: 'omit',
          headers: {
            Accept: 'application/json',
            'X-App-Version': `portal/${appVersion}`,
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(body === undefined ? {} : { 'Content-Type': 'application/json; charset=utf-8' }),
          },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
      } catch (error) {
        throw new NetworkError(error instanceof Error ? error.name : 'fetch');
      } finally {
        clearTimeout(timer);
      }

      if (response.status === 204) return null;

      /** @type {any} */
      let json = null;
      try {
        json = await response.json();
      } catch {
        // A proxy's HTML error page, or an empty body. Handled just below.
      }

      if (response.ok) {
        if (json === null) throw new ApiError(response.status, 'server_error', null, true);
        return json;
      }

      const envelope = json && typeof json === 'object' ? json.error : null;
      throw new ApiError(
        response.status,
        typeof envelope?.code === 'string' ? envelope.code : 'server_error',
        typeof envelope?.message_fa === 'string' ? envelope.message_fa : null,
        envelope?.retryable === true,
      );
    },
  };
}
