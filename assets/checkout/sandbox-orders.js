// @ts-check
// Static-preview sandbox handlers for addresses, orders, payment launch, cancel, and fulfillment step simulator.

import { SITE_ORIGIN } from '../site-context.js';
import {
  DEMO_DISCOUNTS,
  DEMO_RATES,
  FALLBACK_CATALOG,
  errResp,
  jsonResp,
  loadCatalog,
  payableOf,
  writeState,
} from './sandbox-state.js';

export function handleSandboxAddressPost(/** @type {any} */ st, /** @type {any} */ body) {
  const id = body?.id || `addr-${Date.now().toString(36)}`;
  const idx = st.addresses.findIndex((/** @type {any} */ a) => a.id === id);
  const title = String(body?.title ?? '').trim();
  const recipient = String(body?.recipient ?? '').trim();
  const phone = String(body?.phone ?? '').trim();
  const city = String(body?.city ?? '').trim();
  const line = String(body?.line ?? '').trim();
  const postal = String(body?.postal_code ?? '').trim();
  if (!title || !recipient || !phone || !city || !line || !postal) {
    return errResp(400, 'validation_failed', 'عنوان، گیرنده، تلفن، شهر، نشانی و کد پستی را کامل کنید.');
  }
  if (!/^09\d{9}$/.test(phone)) return errResp(400, 'validation_failed', 'شماره‌ی گیرنده یازده رقم است و با ۰۹ شروع می‌شود.');
  if (!/^\d{10}$/.test(postal)) return errResp(400, 'validation_failed', 'کد پستی ده رقم است.');
  if (body?.clear_pin) return errResp(400, 'validation_failed', 'موقعیت دقیق روی نقشه الزامی است و قابل حذف نیست.');
  const hasPin = body?.latitude != null && body?.longitude != null ? true : idx >= 0 ? st.addresses[idx].has_pin : false;
  if (!hasPin) return errResp(400, 'validation_failed', 'ثبت موقعیت دقیق روی نقشه الزامی است.');
  const record = {
    id, title, recipient, phone, city, line, postal_code: postal, has_pin: true,
    is_default: idx >= 0 ? st.addresses[idx].is_default : st.addresses.length === 0,
  };
  if (idx >= 0) st.addresses[idx] = record;
  else st.addresses.push(record);
  writeState(st);
  return jsonResp(200, { items: st.addresses });
}

export async function handleSandboxCreateOrder(/** @type {any} */ st, /** @type {any} */ body, /** @type {string} */ nowIso) {
  const existing = st.orders.find((/** @type {any} */ o) => o.id === body?.id);
  if (existing) return jsonResp(200, existing);
  const byId = await loadCatalog();
  const lines = (Array.isArray(body?.items) ? body.items : []).map((/** @type {any} */ it) => {
    const p = byId.get(String(it.product_id)) || FALLBACK_CATALOG[0];
    const unitPrice = Number(p.festival_price ?? p.list_price ?? 1_900_000);
    return {
      product_id: p.id, product_name: p.name, unit: p.unit || 'کیلوگرم',
      quantity_milli: Number(it.quantity_milli), indicative_price: unitPrice,
      pack_unit: p.pack_unit || 'کیسه', pack_content_milli: p.pack_content_milli || 10000,
    };
  });
  const total = lines.reduce((/** @type {number} */ s, /** @type {any} */ l) => s + Math.round((l.indicative_price * l.quantity_milli) / 1000), 0);
  let discountCode = null;
  let discountAmount = 0;
  if (body?.discount_code) {
    const c = String(body.discount_code).trim().toUpperCase();
    const rule = DEMO_DISCOUNTS[c];
    if (rule && total >= rule.min_total) {
      discountCode = c;
      discountAmount = Math.min(total, rule.amount ?? Math.floor((total * (rule.percent ?? 0)) / 100));
    }
  }
  const addr = st.addresses.find((/** @type {any} */ a) => a.id === body?.address_id);
  /** @type {'post' | 'freight'} */
  const shipping = body?.shipping === 'freight' ? 'freight' : 'post';
  const order = {
    id: body?.id || `ord-${Date.now().toString(36)}`,
    order_number: `S-${String(st.seq++).padStart(4, '0')}`,
    status: 'awaiting_payment', created_at: nowIso, note: body?.note || null,
    indicative_total: total, resulting_transaction_id: null, shipping, shipping_fee: DEMO_RATES[shipping],
    address_text: addr ? `${addr.recipient} (${addr.phone}) — ${addr.city}، ${addr.line}` : st.user.address,
    discount_code: discountCode, discount_amount: discountAmount, flow: 'pay',
    payment_ref_id: null, paid_at: null, items: lines,
  };
  st.orders.unshift(order);
  writeState(st);
  return jsonResp(200, order);
}

export function handleSandboxOrderRoutes(/** @type {string} */ method, /** @type {string} */ path, /** @type {any} */ st, /** @type {string} */ nowIso) {
  if (method === 'GET' && path === '/customer/orders') return jsonResp(200, { items: st.orders });
  const orderMatch = path.match(/^\/customer\/orders\/([^/]+)$/);
  if (method === 'GET' && orderMatch) {
    const found = st.orders.find((/** @type {any} */ o) => o.id === decodeURIComponent(orderMatch[1]));
    return found ? jsonResp(200, found) : errResp(404, 'not_found', 'این سفارش پیدا نشد.');
  }
  const payMatch = path.match(/^\/customer\/orders\/([^/]+)\/pay$/);
  if (method === 'POST' && payMatch) {
    const order = st.orders.find((/** @type {any} */ o) => o.id === decodeURIComponent(payMatch[1]));
    if (!order) return errResp(404, 'not_found', 'این سفارش پیدا نشد.');
    if (order.status === 'paid') {
      return jsonResp(200, {
        already_paid: true, order_id: order.id, order_number: order.order_number, amount: payableOf(order),
        provider: 'sandbox', payment_ref_id: order.payment_ref_id,
        gateway_url: `./index.html?step=payment&order=${encodeURIComponent(order.id)}&paid=1&from=${SITE_ORIGIN}`,
      });
    }
    const authority = `KDJ-${Math.random().toString(36).slice(2, 12).toUpperCase()}`;
    st.attempts[authority] = { authority, order_id: order.id, amount: payableOf(order), status: 'pending', created_at: nowIso };
    writeState(st);
    return jsonResp(200, {
      already_paid: false, order_id: order.id, order_number: order.order_number, amount: payableOf(order),
      provider: 'sandbox', authority, gateway_url: `./gateway.html?authority=${encodeURIComponent(authority)}&from=${SITE_ORIGIN}`,
    });
  }
  const cancelMatch = path.match(/^\/customer\/orders\/([^/]+)\/cancel$/);
  if (method === 'POST' && cancelMatch) {
    const order = st.orders.find((/** @type {any} */ o) => o.id === decodeURIComponent(cancelMatch[1]));
    if (!order) return errResp(404, 'not_found', 'این سفارش پیدا نشد.');
    order.status = 'cancelled';
    writeState(st);
    return jsonResp(200, order);
  }
  const advanceMatch = path.match(/^\/customer\/orders\/([^/]+)\/advance$/);
  if (method === 'POST' && advanceMatch) {
    const order = st.orders.find((/** @type {any} */ o) => o.id === decodeURIComponent(advanceMatch[1]));
    if (!order) return errResp(404, 'not_found', 'این سفارش پیدا نشد.');
    const next = /** @type {Record<string, string>} */ ({ paid: 'preparing', preparing: 'shipped', shipped: 'delivered' })[order.status];
    if (next) {
      order.status = next;
      if (next === 'shipped' && !order.tracking_code) order.tracking_code = `471280${Math.floor(100000000 + Math.random() * 899999999)}`;
      writeState(st);
    }
    return jsonResp(200, order);
  }
  return null;
}
