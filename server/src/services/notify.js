import { getGroup } from './settings.js';
import { sendTemplate, sendMail } from './email/index.js';
import { notifyWhatsApp } from './whatsapp.js';
import { env } from '../config/env.js';

export const siteUrl = (p = '') => env.clientUrls[0].replace(/\/$/, '') + p;
export const money = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const fire = p => Promise.resolve(p).catch(e => console.error('[notify]', e?.message || e));

const EMAIL_TEMPLATE = { registration: 'welcome', orderConfirmation: 'orderConfirmation', paymentSuccess: 'paymentSuccess', paymentFailed: 'paymentFailed', orderStatus: 'orderStatus', enquiryReceived: 'enquiryReceived' };

/** Sends a customer notification on the channels enabled in Admin → Notifications. Never throws. */
export async function notifyCustomer(event, { email, phone, vars }) {
  const n = (await getGroup('notifications')).customer?.[event] || {};
  const out = {};
  if (n.email && email) out.email = await sendTemplate(EMAIL_TEMPLATE[event], email, vars);
  if (n.whatsapp && phone) out.whatsapp = await notifyWhatsApp(event, phone, vars);
  return out;
}

export async function notifyAdmin(event, { title, details }) {
  const [n, contact] = await Promise.all([getGroup('notifications'), getGroup('contact')]);
  const cfg = n.admin?.[event] || {};
  const out = {};
  if (cfg.email) {
    const to = n.adminEmail || contact.supportEmail;
    if (to) out.email = await sendTemplate('adminNotification', to, { title, details, adminUrl: siteUrl('/admin') });
  }
  if (cfg.whatsapp && n.adminWhatsapp) out.whatsapp = await notifyWhatsApp('adminAlert', n.adminWhatsapp, { title, details });
  return out;
}
export { sendMail };
