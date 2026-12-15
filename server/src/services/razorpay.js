import crypto from 'node:crypto';
import { request } from './http.js';
import { safeEqual } from '../utils/crypto.js';

const API = 'https://api.razorpay.com/v1';
const authHeader = cfg => ({ Authorization: 'Basic ' + Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString('base64'), 'Content-Type': 'application/json' });
const errMsg = r => r.data?.error?.description || `Razorpay error (${r.status})`;

export async function createRazorpayOrder(cfg, { amountInr, receipt, notes }) {
  const r = await request(`${API}/orders`, { method: 'POST', headers: authHeader(cfg), body: JSON.stringify({ amount: Math.round(amountInr * 100), currency: 'INR', receipt, notes }) });
  if (!r.ok) throw new Error(errMsg(r));
  return r.data;
}
export async function fetchPayment(cfg, id) {
  const r = await request(`${API}/payments/${encodeURIComponent(id)}`, { headers: authHeader(cfg) });
  return r.ok ? r.data : null;
}
export async function testRazorpayCredentials(cfg) {
  if (!cfg.keyId || !cfg.keySecret) return { ok: false, error: 'Key ID and Key Secret are required for the selected mode.' };
  try {
    const r = await request(`${API}/orders?count=1`, { headers: authHeader(cfg) });
    if (r.status === 401) return { ok: false, error: 'Razorpay rejected these credentials (authentication failed).' };
    return r.ok ? { ok: true, message: `Connected to Razorpay in ${cfg.keyId.startsWith('rzp_live') ? 'live' : 'test'} mode.` } : { ok: false, error: errMsg(r) };
  } catch (e) { return { ok: false, error: e.message }; }
}
/** Checkout signature: HMAC_SHA256(order_id|payment_id, key_secret). */
export function verifyCheckoutSignature(cfg, orderId, paymentId, signature) {
  if (!cfg.keySecret || !orderId || !paymentId || !signature) return false;
  const expected = crypto.createHmac('sha256', cfg.keySecret).update(`${orderId}|${paymentId}`).digest('hex');
  return safeEqual(expected, String(signature));
}
export function verifyWebhookSignature(secret, rawBody, signature) {
  if (!secret || !rawBody || !signature) return false;
  return safeEqual(crypto.createHmac('sha256', secret).update(rawBody).digest('hex'), String(signature));
}
