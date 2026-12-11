// @ts-check
// What this browser remembers: the session, the PIN hash and two preferences.
// No business data is kept — the portal is online-only (D7.13).

const KEY = 'vansales.portal.v1';
/** The shop front's cart, shared with server/web/assets/cart.js. */
const CART_KEY = 'vs-cart';
/** Which storefront (theme1 / theme2 / theme3) sent the buyer here. */
const ORIGIN_KEY = 'vs-shop-origin';

/**
 * @typedef {{ getItem(key: string): string | null, setItem(key: string, value: string): void, removeItem(key: string): void }} KeyValue
 * @typedef {{ token: string, phone: string }} Session
 * @typedef {{ salt: string, hash: string }} PinRecord
 * @typedef {{ session: Session | null, pin: PinRecord | null, toman: boolean, pinOffered: boolean, shownInvoices: string[], theme: string | null }} State
 */

/** A storage for tests and for a browser that refuses localStorage. */
export function memoryStorage() {
  /** @type {Map<string, string>} */
  const map = new Map();
  return {
    getItem: (/** @type {string} */ key) => map.get(key) ?? null,
    setItem: (/** @type {string} */ key, /** @type {string} */ value) => void map.set(key, value),
    removeItem: (/** @type {string} */ key) => void map.delete(key),
  };
}

/** localStorage when it works, memory when it does not (private mode, blocked). */
export function browserStorage() {
  try {
    const probe = `${KEY}.probe`;
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return memoryStorage();
  }
}

export function createStore(/** @type {KeyValue} */ storage) {
  /** @type {State} */
  const blank = { session: null, pin: null, toman: false, pinOffered: false, shownInvoices: [], theme: null };

  /** @returns {State} */
  function read() {
    try {
      const raw = storage.getItem(KEY);
      return raw ? { ...blank, ...JSON.parse(raw) } : { ...blank };
    } catch {
      return { ...blank };
    }
  }

  let state = read();
  const write = (/** @type {Partial<State>} */ patch) => {
    state = { ...state, ...patch };
    storage.setItem(KEY, JSON.stringify(state));
  };

  /**
   * The shop front's cart (server/web/assets/cart.js), kept under its own key in
   * this browser: what the buyer picked on the site, before checkout. Products and
   * quantities only — the order is priced by the server, never from here.
   * @returns {{ id: string, name: string, price: number, unit: string, pack: string | null, per: number, n: number }[]}
   */
  const cart = () => {
    try {
      const lines = JSON.parse(storage.getItem(CART_KEY) ?? '{}');
      const sound = (/** @type {any} */ l) =>
        l && typeof l.id === 'string' && typeof l.name === 'string' && Number.isInteger(l.n) && l.n > 0 && l.n <= 999 &&
        Number.isFinite(l.price) && l.price >= 0 && Number.isFinite(l.per) && l.per > 0;
      return lines && typeof lines === 'object' ? Object.values(lines).filter(sound) : [];
    } catch {
      return [];
    }
  };

  return {
    cart,
    /** Puts lines in the site's cart (an order to repeat), replacing what is there. */
    fillCart: (/** @type {ReturnType<typeof cart>} */ lines) => storage.setItem(CART_KEY, JSON.stringify(Object.fromEntries(lines.map((l) => [l.id, l])))),
    clearCart: () => storage.removeItem(CART_KEY),
    get shopOrigin() {
      const v = storage.getItem(ORIGIN_KEY);
      return v === 'theme2' || v === 'theme3' ? v : 'theme1';
    },
    setShopOrigin: (/** @type {string} */ kind) => {
      if (kind === 'theme1' || kind === 'theme2' || kind === 'theme3') storage.setItem(ORIGIN_KEY, kind);
    },
    get session() {
      return state.session;
    },
    get pin() {
      return state.pin;
    },
    get toman() {
      return state.toman;
    },
    get pinOffered() {
      return state.pinOffered;
    },
    /** The look last told by the server, so a reload opens in it instead of changing colour under the eye. */
    get theme() {
      return state.theme;
    },
    setTheme: (/** @type {string | null} */ theme) => {
      if (state.theme !== theme) write({ theme });
    },
    signIn: (/** @type {Session} */ session) => write({ session }),
    /** Forgets the session and the PIN that guarded it. The display preference stays. */
    signOut: () => write({ session: null, pin: null, pinOffered: false, shownInvoices: [], theme: null }),
    setPin: (/** @type {PinRecord | null} */ pin) => write({ pin, pinOffered: true }),
    declinePin: () => write({ pinOffered: true }),
    setToman: (/** @type {boolean} */ toman) => write({ toman }),
    /** Invoices already opened once for the customer's answer (ADR 008 §7.1). */
    wasShown: (/** @type {string} */ invoiceId) => state.shownInvoices.includes(invoiceId),
    markShown: (/** @type {string} */ invoiceId) => {
      // Only the newest few matter: an answered invoice never comes up again.
      if (!state.shownInvoices.includes(invoiceId)) write({ shownInvoices: [...state.shownInvoices, invoiceId].slice(-50) });
    },
  };
}

const GOOGLE_KEY = 'vansales.google';

/** What this tab was doing when it left for Google (ADR 030): no account data, a random value and a word. */
export function keepGoogleTrip(/** @type {{ nonce: string, intent: string }} */ trip) {
  sessionStorage.setItem(GOOGLE_KEY, JSON.stringify(trip));
}

/** That, once; empty when this tab did not leave, or the browser refuses storage. */
export function takeGoogleTrip() {
  try {
    const trip = JSON.parse(sessionStorage.getItem(GOOGLE_KEY) ?? '{}');
    sessionStorage.removeItem(GOOGLE_KEY);
    return /** @type {{ nonce?: string, intent?: string }} */ (trip);
  } catch {
    return /** @type {{ nonce?: string, intent?: string }} */ ({});
  }
}
