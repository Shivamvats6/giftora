import { Setting } from '../models/index.js';
import { DEFAULTS, SECRETS, LEGACY } from '../config/defaults.js';
import { encrypt, decrypt, MASK } from '../utils/crypto.js';

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
export function deepMerge(base, patch) {
  if (!isObj(base)) return patch === undefined ? base : patch;
  const out = { ...base };
  for (const [k, v] of Object.entries(patch || {})) out[k] = isObj(v) && isObj(base[k]) ? deepMerge(base[k], v) : v;
  return out;
}
const getPath = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
function setPath(o, p, v) { const ks = p.split('.'); let c = o; ks.slice(0, -1).forEach(k => (c = c[k] ??= {})); c[ks.at(-1)] = v; }
const clone = o => JSON.parse(JSON.stringify(o));

let cache = null, cacheAt = 0;
const TTL = 10_000;
export const invalidateSettings = () => { cache = null; };
async function loadAll() {
  if (cache && Date.now() - cacheAt < TTL) return cache;
  const docs = await Setting.find().lean();
  cache = Object.fromEntries(docs.map(d => [d.key, d.value]));
  cacheAt = Date.now();
  return cache;
}

/** Group with defaults + legacy keys + stored values. Secrets are decrypted: for server-side use only. */
export async function getGroup(name) {
  if (!(name in DEFAULTS)) throw new Error(`Unknown settings group: ${name}`);
  const all = await loadAll();
  let value = clone(DEFAULTS[name]);
  for (const k of LEGACY[name] || []) if (all[k] !== undefined && all[k] !== '' && all[k] !== null) value[k] = all[k];
  value = deepMerge(value, all[name] || {});
  for (const p of SECRETS[name] || []) { const v = getPath(value, p); if (v) setPath(value, p, decrypt(v)); }
  return value;
}

/** Same as getGroup but secrets are replaced with a mask. Safe to send to the admin UI. */
export async function getGroupMasked(name) {
  const v = await getGroup(name);
  for (const p of SECRETS[name] || []) if (getPath(v, p)) setPath(v, p, MASK);
  return v;
}

export async function saveGroup(name, patch) {
  if (!(name in DEFAULTS)) throw new Error(`Unknown settings group: ${name}`);
  const all = await loadAll();
  const stored = clone(all[name] || {});
  const incoming = clone(patch || {});
  for (const p of SECRETS[name] || []) {
    const v = getPath(incoming, p);
    if (v === undefined || v === MASK) { // keep existing secret
      const keep = getPath(stored, p);
      if (keep !== undefined) setPath(incoming, p, keep); else if (v === MASK) setPath(incoming, p, '');
    } else setPath(incoming, p, v === '' ? '' : encrypt(v));
  }
  const merged = name === 'emailTemplates' || name === 'pages' ? { ...stored, ...incoming } : deepMerge(stored, incoming);
  await Setting.findOneAndUpdate({ key: name }, { key: name, value: merged }, { upsert: true, new: true });
  invalidateSettings();
  return getGroupMasked(name);
}

// ---- Effective integration config helpers ----
export async function paymentConfig(forceMode) {
  const p = await getGroup('payment');
  const mode = (forceMode || p.mode) === 'live' ? 'live' : 'test';
  const creds = p[mode];
  const ready = !!(creds.keyId && creds.keySecret);
  return { enabled: !!p.onlineEnabled, mode, keyId: creds.keyId, keySecret: creds.keySecret, webhookSecret: creds.webhookSecret, ready, online: !!p.onlineEnabled && ready, raw: p };
}

/** Everything the storefront may know. No secrets, no provider credentials. */
export async function getPublicSettings() {
  const [general, branding, contact, social, seo, homepage, checkout, pages, otp, wa, email] = await Promise.all(
    ['general', 'branding', 'contact', 'social', 'seo', 'homepage', 'checkout', 'pages', 'otp', 'whatsapp', 'email'].map(getGroup));
  const pay = await paymentConfig();
  return {
    ...general, ...branding, ...contact, ...homepage,
    social, seo,
    checkout: { taxEnabled: checkout.taxEnabled, taxRate: checkout.taxRate, taxInclusive: checkout.taxInclusive, taxLabel: checkout.taxLabel, deliveryFee: checkout.deliveryFee, freeDeliveryAbove: checkout.freeDeliveryAbove, minOrder: checkout.minOrder, maxQtyPerItem: checkout.maxQtyPerItem, couponsEnabled: checkout.couponsEnabled, giftMessageEnabled: checkout.giftMessageEnabled, termsNote: checkout.termsNote },
    payment: { onlineEnabled: pay.online, mode: pay.online ? pay.mode : undefined, instructions: pay.raw.instructions, enquiryTitle: pay.raw.enquiryTitle, enquiryText: pay.raw.enquiryText, enquiryButton: pay.raw.enquiryButton },
    otp: { emailEnabled: otp.emailEnabled, phoneEnabled: otp.phoneEnabled, requireEmailVerification: otp.emailEnabled && otp.requireEmailVerification, requirePhoneVerification: otp.phoneEnabled && otp.requirePhoneVerification, length: otp.length, resendCooldownSeconds: otp.resendCooldownSeconds, expiryMinutes: otp.expiryMinutes },
    whatsappChat: wa.enabled && contact.whatsapp ? contact.whatsapp : '',
    pages: { about: pages.about, privacy: pages.privacy, terms: pages.terms, refund: pages.refund, faqs: pages.faqs },
  };
}
