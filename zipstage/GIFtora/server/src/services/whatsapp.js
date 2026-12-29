import crypto from 'node:crypto';
import { getGroup } from './settings.js';
import { request } from './http.js';
import { WhatsAppMessage } from '../models/index.js';
import { normalizePhone } from '../utils/helpers.js';
import { safeEqual } from '../utils/crypto.js';
import { cleanError } from './email/index.js';

const base = c => `https://graph.facebook.com/${c.apiVersion || 'v21.0'}`;
const configured = c => !!(c.accessToken && c.phoneNumberId);
const auth = c => ({ Authorization: `Bearer ${c.accessToken}`, 'Content-Type': 'application/json' });
const apiError = r => r.data?.error?.error_user_msg || r.data?.error?.message || `WhatsApp API error (${r.status})`;

// Ordered body parameters per event. Approved templates must use {{1}}, {{2}} ... in this order.
export const EVENT_PARAMS = {
  registration: ['name'], orderConfirmation: ['name', 'orderNumber', 'total'], paymentSuccess: ['name', 'orderNumber', 'total'],
  paymentFailed: ['name', 'orderNumber', 'total'], orderStatus: ['name', 'orderNumber', 'status'], enquiryReceived: ['name', 'reference'], adminAlert: ['title', 'details'],
};

async function post(cfg, payload) {
  const r = await request(`${base(cfg)}/${cfg.phoneNumberId}/messages`, { method: 'POST', headers: auth(cfg), body: JSON.stringify({ messaging_product: 'whatsapp', ...payload }) });
  if (!r.ok) throw new Error(apiError(r));
  return r.data?.messages?.[0]?.id;
}
const log = (doc) => WhatsAppMessage.create(doc).catch(() => {});

export async function sendTemplateMessage(to, { name, language = 'en', params = [], otpButton } = {}, event = 'custom') {
  const cfg = await getGroup('whatsapp');
  if (!cfg.enabled) return { ok: false, skipped: true, error: 'WhatsApp is disabled in settings.' };
  if (!configured(cfg)) return { ok: false, error: 'WhatsApp access token and phone number ID are required.' };
  if (!name) return { ok: false, skipped: true, error: `No approved template name set for "${event}".` };
  const phone = normalizePhone(to, cfg.defaultCountryCode);
  if (!phone) return { ok: false, error: 'Invalid phone number.' };
  const components = [];
  if (params.length) components.push({ type: 'body', parameters: params.map(p => ({ type: 'text', text: String(p ?? '-').slice(0, 1000) || '-' })) });
  if (otpButton) components.push({ type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: String(otpButton) }] });
  try {
    const id = await post(cfg, { to: phone, type: 'template', template: { name, language: { code: language }, ...(components.length ? { components } : {}) } });
    await log({ direction: 'out', to: phone, kind: 'template', event, template: name, waId: id, status: 'sent' });
    return { ok: true, id };
  } catch (e) {
    await log({ direction: 'out', to: phone, kind: 'template', event, template: name, status: 'failed', error: cleanError(e) });
    return { ok: false, error: cleanError(e) };
  }
}

export async function sendTextMessage(to, body, event = 'text') {
  const cfg = await getGroup('whatsapp');
  if (!cfg.enabled) return { ok: false, skipped: true, error: 'WhatsApp is disabled in settings.' };
  if (!configured(cfg)) return { ok: false, error: 'WhatsApp access token and phone number ID are required.' };
  const phone = normalizePhone(to, cfg.defaultCountryCode);
  if (!phone) return { ok: false, error: 'Invalid phone number.' };
  try {
    const id = await post(cfg, { to: phone, type: 'text', text: { body: String(body).slice(0, 4000), preview_url: false } });
    await log({ direction: 'out', to: phone, kind: 'text', event, text: String(body).slice(0, 500), waId: id, status: 'sent' });
    return { ok: true, id };
  } catch (e) {
    await log({ direction: 'out', to: phone, kind: 'text', event, text: String(body).slice(0, 500), status: 'failed', error: cleanError(e) });
    return { ok: false, error: cleanError(e) };
  }
}

/** Event notification using the template configured for it in admin settings. */
export async function notifyWhatsApp(event, to, vars = {}) {
  const cfg = await getGroup('whatsapp');
  const t = cfg.templates?.[event] || {};
  const params = (EVENT_PARAMS[event] || []).map(k => vars[k]);
  return sendTemplateMessage(to, { name: t.name, language: t.language || 'en', params }, event);
}

export async function sendOtpWhatsApp(to, code) {
  const cfg = await getGroup('whatsapp');
  const t = cfg.templates?.otp || {};
  return sendTemplateMessage(to, { name: t.name, language: t.language || 'en', params: [code], otpButton: t.copyButton ? code : undefined }, 'otp');
}

export async function testConnection() {
  const cfg = await getGroup('whatsapp');
  if (!configured(cfg)) return { ok: false, error: 'Add the access token and phone number ID first.' };
  try {
    const r = await request(`${base(cfg)}/${cfg.phoneNumberId}?fields=display_phone_number,verified_name,quality_rating`, { headers: auth(cfg) });
    if (!r.ok) return { ok: false, error: apiError(r) };
    return { ok: true, info: r.data };
  } catch (e) { return { ok: false, error: cleanError(e) }; }
}

// ---- Webhook ----
export async function verifyWebhookChallenge(q) {
  const cfg = await getGroup('whatsapp');
  if (q['hub.mode'] === 'subscribe' && cfg.verifyToken && safeEqual(q['hub.verify_token'] || '', cfg.verifyToken)) return String(q['hub.challenge']);
  return null;
}
export async function webhookSignatureValid(rawBody, header) {
  const cfg = await getGroup('whatsapp');
  if (!cfg.appSecret || !header || !rawBody) return false;
  const expected = 'sha256=' + crypto.createHmac('sha256', cfg.appSecret).update(rawBody).digest('hex');
  return safeEqual(header, expected);
}
export async function handleWebhook(payload) {
  for (const entry of payload?.entry || []) for (const ch of entry.changes || []) {
    const v = ch.value || {};
    for (const m of v.messages || []) {
      await log({ direction: 'in', from: m.from, kind: m.type, text: m.text?.body?.slice(0, 1000) || '', waId: m.id, status: 'received' });
    }
    for (const s of v.statuses || []) {
      await WhatsAppMessage.updateOne({ waId: s.id }, { status: s.status, error: s.errors?.[0]?.title }).catch(() => {});
    }
  }
}
