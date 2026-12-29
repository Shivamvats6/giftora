import { getGroup } from '../settings.js';
import { request } from '../http.js';
import { sendOtpWhatsApp } from '../whatsapp.js';
import { normalizePhone } from '../../utils/helpers.js';
import { env } from '../../config/env.js';
import { cleanError } from '../email/index.js';

// Phone OTP provider abstraction. Each provider returns { ok, error? } and never pretends on failure.
const providers = {
  whatsapp: async (phone, code) => sendOtpWhatsApp(phone, code),

  msg91: async (phone, code, { otp }) => {
    const c = otp.msg91;
    if (!c.authKey || !c.templateId) return { ok: false, error: 'MSG91 auth key and template ID are not configured.' };
    const q = new URLSearchParams({ template_id: c.templateId, mobile: phone, otp: code, ...(c.senderId ? { sender: c.senderId } : {}) });
    const r = await request(`https://control.msg91.com/api/v5/otp?${q}`, { method: 'POST', headers: { authkey: c.authKey, 'Content-Type': 'application/json' }, body: '{}' });
    return r.ok && r.data?.type !== 'error' ? { ok: true } : { ok: false, error: r.data?.message || `MSG91 error (${r.status})` };
  },

  twilio: async (phone, code, { otp, siteName }) => {
    const c = otp.twilio;
    if (!c.accountSid || !c.authToken || !c.fromNumber) return { ok: false, error: 'Twilio account SID, auth token and sender number are not configured.' };
    const body = new URLSearchParams({ To: '+' + phone, From: c.fromNumber, Body: `${code} is your ${siteName} verification code.` });
    const r = await request(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(c.accountSid)}/Messages.json`, {
      method: 'POST', body, headers: { Authorization: 'Basic ' + Buffer.from(`${c.accountSid}:${c.authToken}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    return r.ok ? { ok: true } : { ok: false, error: r.data?.message || `Twilio error (${r.status})` };
  },

  // Development only: prints the code to the server console. Nothing is delivered to the user.
  console: async (phone, code) => {
    if (env.isProd) return { ok: false, error: 'The console provider is for development only and is disabled in production.' };
    console.log(`[otp:dev] phone ${phone} code ${code}`);
    return { ok: true, dev: true };
  },
};

export const PHONE_PROVIDERS = Object.keys(providers);

export async function sendPhoneOtp(phoneInput, code) {
  const otp = await getGroup('otp');
  const [wa, general] = [await getGroup('whatsapp'), await getGroup('general')];
  const phone = normalizePhone(phoneInput, wa.defaultCountryCode);
  const fn = providers[otp.phoneProvider];
  if (!fn) return { ok: false, error: 'No phone OTP provider selected.' };
  try { return await fn(phone, code, { otp, siteName: general.siteName }); }
  catch (e) { return { ok: false, error: cleanError(e) }; }
}
