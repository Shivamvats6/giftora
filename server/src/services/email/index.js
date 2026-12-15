import { getGroup } from '../settings.js';
import { env } from '../../config/env.js';
import { smtpProvider } from './smtp.js';
import { TEMPLATE_META, renderLayout, fill } from './templates.js';

// Provider registry: add another provider (SES, SendGrid...) here without touching application logic.
const providers = { smtp: smtpProvider };

export function cleanError(e) {
  const m = String(e?.response || e?.message || e || 'Unknown error');
  return m.replace(/(pass(word)?|token|secret)[=:]\s*\S+/gi, '$1=***').slice(0, 300);
}

async function brand() {
  const [g, b, c] = await Promise.all([getGroup('general'), getGroup('branding'), getGroup('contact')]);
  const logoUrl = b.logo ? (b.logo.startsWith('http') ? b.logo : env.publicApiUrl + b.logo) : '';
  return { siteName: g.siteName, tagline: g.tagline, primaryColor: b.primaryColor, logoUrl, supportEmail: c.supportEmail };
}

/** Low-level send. Returns { ok, skipped?, error? } and never throws. */
export async function sendMail({ to, subject, html, text, replyTo }, { force = false } = {}) {
  const cfg = await getGroup('email');
  const provider = providers.smtp;
  if (!cfg.enabled && !force) return { ok: false, skipped: true, error: 'Email notifications are disabled in settings.' };
  if (!provider.configured(cfg)) return { ok: false, error: 'Email (SMTP) is not configured. Add host and sender email in Admin → Email.' };
  try {
    const r = await provider.send(cfg, { to, subject, html, text, replyTo });
    return { ok: true, id: r.id };
  } catch (e) {
    console.error('[email] send failed:', cleanError(e));
    return { ok: false, error: cleanError(e) };
  }
}

export async function renderTemplate(key, vars = {}) {
  const meta = TEMPLATE_META[key];
  if (!meta) throw new Error(`Unknown email template: ${key}`);
  const overrides = (await getGroup('emailTemplates'))[key] || {};
  const b = await brand();
  const allVars = { siteName: b.siteName, ...vars };
  const tpl = { subject: overrides.subject || meta.subject, body: overrides.body || meta.body };
  return { ...renderLayout({ ...tpl, vars: allVars, brand: b }), enabled: overrides.enabled !== false };
}

export async function sendTemplate(key, to, vars = {}, opts = {}) {
  if (!to) return { ok: false, skipped: true, error: 'No recipient' };
  const r = await renderTemplate(key, vars);
  if (!r.enabled && !opts.force) return { ok: false, skipped: true, error: 'Template disabled' };
  return sendMail({ to, subject: r.subject, html: r.html, text: r.text, replyTo: opts.replyTo }, opts);
}

export async function sendTestEmail(to) {
  const cfg = await getGroup('email');
  if (!providers.smtp.configured(cfg)) return { ok: false, error: 'Add SMTP host and sender email first.' };
  try { await providers.smtp.verify(cfg); } catch (e) { return { ok: false, error: 'SMTP connection failed: ' + cleanError(e) }; }
  const b = await brand();
  const r = renderLayout({ subject: `${b.siteName} test email`, body: 'This is a test email from your admin dashboard.\n\nIf you can read this, your SMTP settings are working.', vars: {}, brand: b });
  return sendMail({ to, ...r }, { force: true });
}

export { TEMPLATE_META, fill };
