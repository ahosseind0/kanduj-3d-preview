// @ts-check
// The three ways a call fails. Screens never see a raw exception text (DEFAULTS).

/** The server answered with the error envelope of the contract (§8 of doc 04). */
export class ApiError extends Error {
  /**
   * @param {number} status
   * @param {string} code
   * @param {string | null} messageFa display-ready Persian, when the server sent one
   * @param {boolean} retryable
   */
  constructor(status, code, messageFa, retryable) {
    super(code);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.messageFa = messageFa;
    this.retryable = retryable;
  }

  /** The session is gone or was revoked by the owner: activation is needed again. */
  get sessionEnded() {
    return this.status === 401 || this.code === 'device_revoked';
  }
}

/** No answer at all: offline, timed out, DNS. The portal shows a retry (D7.13). */
export class NetworkError extends Error {
  constructor(/** @type {string} */ reason) {
    super(reason);
    this.name = 'NetworkError';
  }
}

/** A 2xx answer that is not what the contract says. Treated as a server fault. */
export class ContractError extends Error {
  constructor(/** @type {string} */ path, /** @type {string} */ expected) {
    super(`${path}: expected ${expected}`);
    this.name = 'ContractError';
    this.path = path;
  }
}
