import { Router } from 'express';
import crypto from 'node:crypto';
import { requirePerm, userPermissions } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/async.js';
import { HttpError, bad } from '../../utils/http.js';
import { MASK } from '../../utils/crypto.js';
import { isEmail } from '../../utils/helpers.js';
import { DEFAULTS, GROUP_PERMISSION, LEGACY } from '../../config/defaults.js';
import { getGroup, getGroupMasked, saveGroup, paymentConfig } from '../../services/settings.js';
import { testRazorpayCredentials } from '../../services/razorpay.js';
import { sendTestEmail, TEMPLATE_META, renderTemplate } from '../../services/email/index.js';
import { testConnection, sendTemplateMessage, sendTextMessage } from '../../services/whatsapp.js';
import { sendPhoneOtp, PHONE_PROVIDERS } from '../../services/sms/index.js';
import { sendTemplate } from '../../services/email/index.js';
import { WhatsAppMessage } from '../../models/index.js';
import { audit } from '../../services/audit.js';
import { env } from '../../config/env.js';
import { paginate } from '../../utils/helpers.js';

const r = Router();
const num = (v, min, max, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : d; };
const url = p => env.publicApiUrl + '/api' + p;

// Per-group normalisation so bad input can never break the integration.
const normalize = {
  payment: p => { if (p.mode && !['test', 'live'].includes(p.mode)) throw bad('Mode must be test or live'); if (p.onlineEnabled !== undefined) p.onlineEnabled = !!p.onlineEnabled; for (const m of ['test', 'live']) for (const k of ['keyId', 'keySecret', 'webhookSecret']) if (typeof p[m]?.[k] === 'string') p[m][k] = p[m][k].trim(); return p; },
  email: e => { if (e.secure && !['tls', 'ssl', 'none'].includes(e.secure)) throw bad('Encryption must be TLS, SSL or None'); if (e.port !== undefined) e.port = num(e.port, 1, 65535, 587); if (e.fromEmail && !isEmail(e.fromEmail)) throw bad('Enter a valid sender email'); if (e.host) e.host = String(e.host).trim(); return e; },
  otp: o => {
    if (o.length !== undefined) o.length = num(o.length, 4, 8, 6); if (o.expiryMinutes !== undefined) o.expiryMinutes = num(o.expiryMinutes, 1, 60, 10);
    if (o.resendCooldownSeconds !== undefined) o.resendCooldownSeconds = num(o.resendCooldownSeconds, 10, 600, 45); if (o.maxAttempts !== undefined) o.maxAttempts = num(o.maxAttempts, 1, 10, 5);
    if (o.maxResendsPerHour !== undefined) o.maxResendsPerHour = num(o.maxResendsPerHour, 1, 30, 5); if (o.ratePerIpPerHour !== undefined) o.ratePerIpPerHour = num(o.ratePerIpPerHour, 1, 500, 20);
    if (o.emailProvider && !['smtp', 'console'].includes(o.emailProvider)) throw bad('Unknown email OTP provider');
    if (o.phoneProvider && !PHONE_PROVIDERS.includes(o.phoneProvider)) throw bad('Unknown phone OTP provider');
    if ((o.emailProvider === 'console' || o.phoneProvider === 'console') && env.isProd) throw bad('The console provider is for development only and cannot be used in production');
    return o;
  },
  whatsapp: w => { if (w.apiVersion && !/^v\d+\.\d+$/.test(w.apiVersion)) throw bad('API version must look like v21.0'); if (w.defaultCountryCode) w.defaultCountryCode = String(w.defaultCountryCode).replace(/\D/g, '').slice(0, 4); return w; },
  checkout: c => { for (const k of ['taxRate']) if (c[k] !== undefined) c[k] = num(c[k], 0, 100, 0); for (const k of ['deliveryFee', 'freeDeliveryAbove', 'minOrder']) if (c[k] !== undefined) c[k] = Math.max(0, Number(c[k]) || 0); if (c.maxQtyPerItem !== undefined) c.maxQtyPerItem = num(c.maxQtyPerItem, 1, 50, 10); return c; },
  pages: p => { if (p.faqs) p.faqs = (Array.isArray(p.faqs) ? p.faqs : []).slice(0, 50).map(f => ({ q: String(f.q || '').slice(0, 300), a: String(f.a || '').slice(0, 3000) })).filter(f => f.q); return p; },
};

const metaFor = async group => {
  if (group === 'payment') { const p = await paymentConfig(); return { webhookUrl: url('/payments/webhook'), onlineReady: p.ready, onlineActive: p.online, activeMode: p.mode }; }
  if (group === 'whatsapp') return { webhookUrl: url('/whatsapp/webhook') };
  if (group === 'otp') return { phoneProviders: PHONE_PROVIDERS, isProduction: env.isProd };
  return {};
};

// Permission is resolved per group.
const groupGuard = (req, res, next) => {
  const perm = GROUP_PERMISSION[req.params.group];
  if (!perm) return next(new HttpError(404, 'Unknown settings group'));
  return requirePerm(perm)(req, res, next);
};

// Legacy flat settings (kept for backward compatibility).
r.get('/settings', requirePerm('settings.general'), asyncHandler(async (req, res) => {
  const out = {};
  for (const [g, keys] of Object.entries(LEGACY)) { const v = await getGroup(g); for (const k of keys) out[k] = v[k]; }
  res.json(out);
}));
r.put('/settings', requirePerm('settings.general'), asyncHandler(async (req, res) => {
  for (const [g, keys] of Object.entries(LEGACY)) { const patch = Object.fromEntries(keys.filter(k => req.body[k] !== undefined).map(k => [k, req.body[k]])); if (Object.keys(patch).length) await saveGroup(g, patch); }
  await audit(req, 'settings.update', 'Settings', 'legacy', 'Updated website settings');
  res.json({ message: 'Settings saved' });
}));

r.get('/settings/:group', groupGuard, asyncHandler(async (req, res) => res.json({ values: await getGroupMasked(req.params.group), meta: await metaFor(req.params.group) })));
r.put('/settings/:group', groupGuard, asyncHandler(async (req, res) => {
  const g = req.params.group;
  const patch = normalize[g] ? normalize[g](structuredClone(req.body || {})) : req.body || {};
  const values = await saveGroup(g, patch);
  const changed = Object.keys(patch).filter(k => typeof patch[k] !== 'object' || patch[k] === null).concat(Object.keys(patch).filter(k => typeof patch[k] === 'object' && patch[k] !== null));
  await audit(req, 'settings.update', 'Settings', g, `Updated ${g} settings`, { fields: changed }); // field names only, never values
  res.json({ values, meta: await metaFor(g), message: 'Settings saved' });
}));

// ---- Integration tests ----
r.post('/settings/payment/test', requirePerm('settings.payment'), asyncHandler(async (req, res) => {
  const mode = req.body.mode === 'live' ? 'live' : 'test';
  const stored = await paymentConfig(mode);
  const cfg = { keyId: req.body.keyId || stored.keyId, keySecret: req.body.keySecret && req.body.keySecret !== MASK ? req.body.keySecret : stored.keySecret };
  const out = await testRazorpayCredentials(cfg);
  await audit(req, 'payment.test', 'Settings', 'payment', `Razorpay ${mode} connection test: ${out.ok ? 'ok' : 'failed'}`);
  res.status(out.ok ? 200 : 400).json(out.ok ? out : { message: out.error });
}));
r.post('/settings/email/test', requirePerm('settings.email'), asyncHandler(async (req, res) => {
  const to = String(req.body.to || req.user.email);
  if (!isEmail(to)) throw bad('Enter a valid recipient email');
  const out = await sendTestEmail(to);
  await audit(req, 'email.test', 'Settings', 'email', `Test email to ${to}: ${out.ok ? 'sent' : 'failed'}`);
  res.status(out.ok ? 200 : 502).json(out.ok ? { message: `Test email sent to ${to}` } : { message: out.error });
}));
r.post('/settings/whatsapp/test', requirePerm('settings.whatsapp'), asyncHandler(async (req, res) => {
  const { mode = 'connection', to, template, language, text } = req.body;
  let out;
  if (mode === 'connection') { out = await testConnection(); if (out.ok) return res.json({ message: `Connected${out.info?.display_phone_number ? ' · ' + out.info.display_phone_number : ''}${out.info?.verified_name ? ' · ' + out.info.verified_name : ''}`, info: out.info }); }
  else {
    if (!to) throw bad('Enter a WhatsApp number to send to');
    const wa = await getGroup('whatsapp');
    // WhatsApp only lets businesses start a conversation with an approved template. "hello_world" ships with every new Meta test number.
    out = mode === 'text' ? await sendTextMessage(to, text || 'Test message from your GIFtora admin dashboard.', 'test') : await sendTemplateMessage(to, { name: template || 'hello_world', language: language || 'en_US' }, 'test');
    if (out.skipped && !wa.enabled) out.error = 'Enable WhatsApp and save settings first.';
    if (out.ok) return res.json({ message: 'Test message accepted by WhatsApp. Delivery status appears in the message log.' });
  }
  res.status(502).json({ message: out.error });
}));
r.post('/settings/otp/test', requirePerm('settings.otp'), asyncHandler(async (req, res) => {
  const { channel, target } = req.body;
  const otp = await getGroup('otp');
  const code = '482913'.slice(0, otp.length).padEnd(otp.length, '0');
  let out;
  if (channel === 'email') {
    if (!isEmail(target)) throw bad('Enter a valid email');
    out = otp.emailProvider === 'console' && !env.isProd ? (console.log(`[otp:dev] test email ${target} code ${code}`), { ok: true, dev: true }) : await sendTemplate('registerOtp', target, { otp: code, expiryMinutes: otp.expiryMinutes });
  } else if (channel === 'phone') out = await sendPhoneOtp(target, code);
  else throw bad('Choose email or phone');
  if (!out.ok) return res.status(502).json({ message: out.error || 'Delivery failed' });
  res.json({ message: out.dev ? 'Development provider: the code was printed to the server console, not delivered.' : 'Test code sent. It is not stored and cannot be used to register.' });
}));
r.post('/settings/whatsapp/generate-token', requirePerm('settings.whatsapp'), asyncHandler(async (req, res) => {
  const token = crypto.randomBytes(24).toString('hex');
  await saveGroup('whatsapp', { verifyToken: token });
  await audit(req, 'whatsapp.token', 'Settings', 'whatsapp', 'Generated new webhook verify token');
  res.json({ verifyToken: token });
}));
r.get('/whatsapp/messages', requirePerm('settings.whatsapp'), asyncHandler(async (req, res) => res.json(await paginate(WhatsAppMessage, req.query.direction ? { direction: req.query.direction } : {}, { page: req.query.page, limit: req.query.limit || 20 }))));

// ---- Email templates ----
r.get('/email-templates', requirePerm('settings.email'), asyncHandler(async (req, res) => {
  const o = await getGroup('emailTemplates');
  res.json(Object.entries(TEMPLATE_META).map(([key, m]) => ({ key, label: m.label, vars: m.vars, subject: o[key]?.subject || m.subject, body: o[key]?.body || m.body, enabled: o[key]?.enabled !== false, customized: !!(o[key]?.subject || o[key]?.body), defaultSubject: m.subject, defaultBody: m.body })));
}));
r.put('/email-templates/:key', requirePerm('settings.email'), asyncHandler(async (req, res) => {
  const key = req.params.key;
  if (!TEMPLATE_META[key]) throw new HttpError(404, 'Unknown template');
  const subject = String(req.body.subject || '').slice(0, 200).trim(), body = String(req.body.body || '').slice(0, 8000).trim();
  if (!subject || !body) throw bad('Subject and message are required');
  const cur = await getGroup('emailTemplates');
  await saveGroup('emailTemplates', { [key]: { subject, body, enabled: req.body.enabled !== false } });
  await audit(req, 'email.template', 'EmailTemplate', key, `Edited email template: ${TEMPLATE_META[key].label}`);
  res.json({ message: 'Template saved' });
}));
r.delete('/email-templates/:key', requirePerm('settings.email'), asyncHandler(async (req, res) => {
  const key = req.params.key;
  if (!TEMPLATE_META[key]) throw new HttpError(404, 'Unknown template');
  const cur = await getGroup('emailTemplates'); delete cur[key];
  const { Setting } = await import('../../models/index.js'); const { invalidateSettings } = await import('../../services/settings.js');
  await Setting.findOneAndUpdate({ key: 'emailTemplates' }, { key: 'emailTemplates', value: cur }, { upsert: true }); invalidateSettings();
  await audit(req, 'email.template', 'EmailTemplate', key, `Reset email template to default: ${TEMPLATE_META[key].label}`);
  res.json({ message: 'Template reset to default' });
}));
r.post('/email-templates/:key/preview', requirePerm('settings.email'), asyncHandler(async (req, res) => {
  const key = req.params.key;
  if (!TEMPLATE_META[key]) throw new HttpError(404, 'Unknown template');
  const sample = { name: 'Aarav', otp: '482913', expiryMinutes: 10, orderNumber: 'GIF-261213-4821', total: '₹2,500', itemsList: '• Amazon Gift Card (₹500) × 5', orderUrl: 'https://example.com/orders/1', retryUrl: 'https://example.com/orders/1', reason: 'Bank declined the payment', status: 'completed', note: 'Your gift cards have been delivered.', reference: 'ENQ-AB12CD', paymentId: 'pay_TestPayment123', resetUrl: 'https://example.com/reset-password?token=abc', shopUrl: 'https://example.com/shop', title: 'New paid order', details: 'Aarav · ₹2,500', adminUrl: 'https://example.com/admin' };
  const { fill } = await import('../../services/email/templates.js');
  const { renderLayout } = await import('../../services/email/templates.js');
  const overrides = { subject: req.body.subject, body: req.body.body };
  if (overrides.subject || overrides.body) {
    const m = TEMPLATE_META[key];
    const g = await getGroup('general');
    return res.json({ subject: fill(overrides.subject || m.subject, sample), html: renderLayout({ subject: overrides.subject || m.subject, body: overrides.body || m.body, vars: { ...sample, siteName: g.siteName }, brand: { siteName: g.siteName, tagline: g.tagline, primaryColor: (await getGroup('branding')).primaryColor, supportEmail: (await getGroup('contact')).supportEmail } }).html });
  }
  const out = await renderTemplate(key, sample);
  res.json({ subject: out.subject, html: out.html });
}));

export default r;
