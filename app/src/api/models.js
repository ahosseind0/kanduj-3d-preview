// @ts-check
// The customer response models, as an allowlist (ADR 008 §4).
//
// A server response crosses a trust boundary. Every one is rebuilt here field by
// field: a field reaches a screen only if it is named below, and with the type
// stated. Whatever else the server sent is dropped before anything can read it.
// `test/models.test.mjs` fails if a name below looks like cost, profit, expense,
// a check transfer, a coordinate or an internal id — the same rule the server
// must test on its side.
//
// The server is the enforcement. This file is the portal not depending on it.

import { ContractError } from './errors.js';

/**
 * @template T
 * @typedef {((value: unknown, path: string) => T) & { fields?: Record<string, Parser<any>>, item?: Parser<any> }} Parser
 */

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/** @type {Parser<string>} */
const str = (value, path) => {
  if (typeof value !== 'string') throw new ContractError(path, 'string');
  return value;
};

/** @type {Parser<number>} A safe integer: money in Rial, a milli quantity, a count. */
const int = (value, path) => {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw new ContractError(path, 'integer');
  }
  return value;
};

/** @type {Parser<boolean>} */
const bool = (value, path) => {
  if (typeof value !== 'boolean') throw new ContractError(path, 'boolean');
  return value;
};

/** @type {Parser<string>} `YYYY-MM-DD`, Gregorian. */
const day = (value, path) => {
  if (typeof value !== 'string' || !DAY.test(value)) throw new ContractError(path, 'YYYY-MM-DD');
  return value;
};

/** @type {Parser<string>} ISO-8601 UTC with `Z`. */
const instant = (value, path) => {
  if (typeof value !== 'string' || !INSTANT.test(value) || Number.isNaN(Date.parse(value))) {
    throw new ContractError(path, 'ISO-8601 UTC instant');
  }
  return value;
};

/**
 * A wire enum. An unknown value is kept as it came, not refused: the contract
 * lets the server add members, and a screen falls back to a neutral label.
 * @type {Parser<string>}
 */
const wire = str;

/**
 * @template T
 * @param {Parser<T>} inner
 * @returns {Parser<T | null>}
 */
const nullable = (inner) => (value, path) => (value === null || value === undefined ? null : inner(value, path));

/**
 * @template T
 * @param {Parser<T>} item
 * @returns {Parser<T[]>}
 */
function list(item) {
  /** @type {Parser<T[]>} */
  const parser = (value, path) => {
    if (!Array.isArray(value)) throw new ContractError(path, 'array');
    return value.map((entry, index) => item(entry, `${path}[${index}]`));
  };
  parser.item = item;
  return parser;
}

/**
 * @template {Record<string, Parser<any>>} F
 * @param {F} fields
 * @returns {Parser<{ [K in keyof F]: ReturnType<F[K]> }>}
 */
function obj(fields) {
  /** @type {Parser<any>} */
  const parser = (value, path) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      throw new ContractError(path, 'object');
    }
    /** @type {Record<string, unknown>} */
    const out = {};
    for (const [name, parse] of Object.entries(fields)) {
      out[name] = parse(/** @type {Record<string, unknown>} */ (value)[name], `${path}.${name}`);
    }
    return out;
  };
  parser.fields = fields;
  return parser;
}

// --- The models -------------------------------------------------------------

/** The shop's own file, display-only (D7.12, D14.4). No coordinates (D7.11). */
export const Shop = obj({
  id: str,
  code: str,
  name: str,
  owner_name: nullable(str),
  phone: nullable(str),
  address: nullable(str),
  salesperson_name: nullable(str),
  credit_limit: int,
});

/**
 * What this customer's class may use (ADR 013). The server decides each one; a
 * part that is `false` is neither drawn nor reachable by its address.
 */
export const Features = obj({
  account: bool,
  checks: bool,
  orders: bool,
  messages: bool,
  acknowledgement: bool,
  dashboard: bool,
});

/** A ledger row as a list shows it. `amount` is signed: positive adds to the debt. */
export const TransactionBrief = obj({
  id: str,
  type: wire,
  document_number: nullable(str),
  occurred_at: instant,
  amount: int,
  payment_method: nullable(wire),
  reversed: bool,
  acknowledgement_state: nullable(wire),
});

export const GoogleOptions = obj({ enabled: bool });
export const GoogleStart = obj({ url: str });
export const GoogleState = obj({ enabled: bool, linked: bool, email: nullable(str) });

export const CodeRequested = obj({
  expires_in_s: int,
  delivery: wire,
  telegram_bot: nullable(str),
});

export const Activated = obj({
  session_token: str,
  shop: Shop,
  features: Features,
});

export const Me = obj({
  customer_class: wire,
  /** The look the class wears (ADR 014). A name the portal has no colours for is drawn as the plain one. */
  theme: wire,
  shop: Shop,
  features: Features,
  unread_notifications: int,
  awaiting_acknowledgement: list(TransactionBrief),
  /** `personal` (signed up on the site, ADR 017) or `shop`. Older servers send neither: a shop. */
  account_kind: nullable(wire),
  /** A personal buyer's details, given or not yet. */
  profile_complete: nullable(bool),
});

export const ProfileSaved = obj({
  shop: Shop,
  profile_complete: bool,
});

export const Check = obj({
  id: str,
  number: str,
  bank_name: nullable(str),
  amount: int,
  due_date: day,
  status: wire,
  received_at: instant,
});

const PendingChecks = obj({
  count: int,
  total: int,
});

export const Home = obj({
  balance: int,
  credit_limit: int,
  pending_checks: PendingChecks,
  next_checks: list(Check),
  recent: list(TransactionBrief),
});

export const Statement = obj({
  from: day,
  to: day,
  opening_balance: int,
  total_debit: int,
  total_credit: int,
  closing_balance: int,
  pending_checks: PendingChecks,
  rows: list(
    obj({
      id: str,
      type: wire,
      document_number: nullable(str),
      occurred_at: instant,
      amount: int,
      payment_method: nullable(wire),
      reversed: bool,
      running_balance: int,
    }),
  ),
});

/** One document in full: what the paper says, and nothing the paper does not. */
export const Document = obj({
  id: str,
  type: wire,
  document_number: nullable(str),
  occurred_at: instant,
  amount: int,
  payment_method: nullable(wire),
  reversed: bool,
  reverses_id: nullable(str),
  reason_code: nullable(str),
  subtotal: nullable(int),
  discount_total: nullable(int),
  total: nullable(int),
  items: list(
    obj({
      id: str,
      product_name: str,
      unit: str,
      quantity_milli: int,
      unit_price: int,
      discount_amount: int,
      line_total: int,
      pack_unit: nullable(str),
      pack_content_milli: nullable(int),
    }),
  ),
  check: nullable(Check),
  remarks: list(obj({ id: str, body: str, created_at: instant })),
  acknowledgement: nullable(
    obj({
      state: wire,
      reason: nullable(str),
      decided_at: instant,
    }),
  ),
});

export const CheckList = obj({ items: list(Check) });

export const CatalogueItem = obj({
  id: str,
  name: str,
  category_name: nullable(str),
  unit: str,
  quantity_step_milli: int,
  pack_unit: nullable(str),
  pack_content_milli: nullable(int),
  list_price: int,
  // Whether it can be ordered — never how much there is (ADR 013 §1).
  availability: wire,
});

export const Catalogue = obj({ items: list(CatalogueItem) });

export const Order = obj({
  id: str,
  order_number: nullable(str),
  status: wire,
  created_at: instant,
  note: nullable(str),
  indicative_total: int,
  resulting_transaction_id: nullable(str),
  // How the store set it on its way (ADR 026). Older servers send none of these.
  flow: nullable(wire),
  shipping: nullable(wire),
  shipping_fee: nullable(int),
  address_text: nullable(str),
  discount_code: nullable(str),
  discount_amount: nullable(int),
  payment_ref_id: nullable(str),
  paid_at: nullable(instant),
  items: list(
    obj({
      product_id: str,
      product_name: str,
      unit: str,
      quantity_milli: int,
      indicative_price: int,
      pack_unit: nullable(str),
      pack_content_milli: nullable(int),
    }),
  ),
});

export const OrderList = obj({ items: list(Order) });

export const PaymentStart = obj({
  already_paid: bool,
  order_id: str,
  order_number: str,
  amount: int,
  provider: wire,
  gateway_url: str,
  payment_ref_id: nullable(str),
});

/**
 * One of a buyer's addresses (ADR 026 §4): whether it has a pin on the map,
 * never where — the buyer writes the pin, the seller reads it.
 */
export const Address = obj({
  id: str,
  title: str,
  recipient: str,
  phone: str,
  city: str,
  line: str,
  postal_code: nullable(str),
  has_pin: bool,
  is_default: bool,
});

export const AddressList = obj({ items: list(Address) });

export const NotificationList = obj({
  items: list(
    obj({
      id: str,
      kind: wire,
      body_fa: str,
      created_at: instant,
      read_at: nullable(instant),
      link_type: nullable(wire),
      link_id: nullable(str),
    }),
  ),
});

export const Message = obj({
  id: str,
  subject: wire,
  body: str,
  sender_role: wire,
  created_at: instant,
});

export const MessageList = obj({ items: list(Message) });

/** The shop's own buying over a period. No cost in it, by construction. */
export const Dashboard = obj({
  from: day,
  to: day,
  invoiced_total: int,
  paid_total: int,
  invoice_count: int,
  last_invoice_at: nullable(instant),
  products: list(
    obj({
      product_id: str,
      name: str,
      unit: str,
      quantity_milli: int,
      amount: int,
    }),
  ),
});

/** The buyer's tier (ADR 027): their own kilos, the ladder, whether «ویژه» was asked for. */
export const Level = obj({
  tier: wire,
  kg: int,
  window_months: int,
  next_tier: nullable(wire),
  next_from_kg: nullable(int),
  keep_by: nullable(day),
  tiers: list(obj({ name: wire, from_kg: int, early_hours: int })),
  is_special: bool,
  request: wire,
});

export const Points = obj({
  balance: int,
  multiplier_percent: int,
  lapsing: int,
  lapses_on: nullable(day),
  paused_until: nullable(day),
  habits: list(obj({ kind: wire, points: int })),
  missions: list(obj({ id: wire, need: int, done: int, points: int, ready: bool })),
  rewards: list(obj({ id: wire, points: int, amount: int, min_total: int, valid_days: int })),
  codes: list(obj({ code: str, amount: int, min_total: int, ends_on: day, used: bool })),
  history: list(obj({ kind: wire, points: int, created_at: instant })),
});

/** Every top-level model, for the allowlist test. */
export const ALL_MODELS = {
  Points,
  Shop,
  Features,
  TransactionBrief,
  CodeRequested,
  GoogleOptions,
  GoogleStart,
  GoogleState,
  Activated,
  Me,
  Check,
  Home,
  Statement,
  Document,
  CheckList,
  Catalogue,
  Order,
  OrderList,
  PaymentStart,
  Address,
  AddressList,
  NotificationList,
  Message,
  MessageList,
  Dashboard,
  Level,
};
