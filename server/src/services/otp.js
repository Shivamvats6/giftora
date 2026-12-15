import jwt from 'jsonwebtoken';
import { Otp, User } from '../models/index.js';
import { getGroup } from './settings.js';
import { sendTemplate } from './email/index.js';
import { sendPhoneOtp } from './sms/index.js';
import { env } from '../config/env.js';
import { HttpError, bad } from '../utils/http.js';
import { hmac, randomOtp, safeEqual } from '../utils/crypto.js';
import { isEmail, normalizePhone } from '../utils/helpers.js';

const hashCode = (code, channel, target, purpose) => hmac(`${channel}|${target}|${purpose}|${code}`);

async function normalizeTarget(channel, target) {
  if (channel === 'email') {
    const e = String(target || '').trim().toLowerCase();
    if (!isEmail(e)) throw bad('Enter a valid email address');
    return e;
  }
  if (channel === 'phone') {
    const wa = await getGroup('whatsapp');
    const p = normalizePhone(target, wa.defaultCountryCode);
    if (!p) throw bad('Enter a valid mobile number');
    return p;
  }
  throw bad('Unknown OTP channel');
}

export async function sendOtp({ channel, target, purpose = 'register', ip, name }) {
  const cfg = await getGroup('otp');
  if (channel === 'email' && !cfg.emailEnabled) throw bad('Email OTP is currently disabled');
  if (channel === 'phone' && !cfg.phoneEnabled) throw bad('Mobile OTP is currently disabled');
  target = await normalizeTarget(channel, target);

  if (purpose === 'register') {
    const taken = await User.exists(channel === 'email' ? { email: target } : { phone: target });
    if (taken) throw new HttpError(409, channel === 'email' ? 'This email is already registered. Try signing in.' : 'This mobile number is already registered. Try signing in.');
  }

  const now = Date.now();
  const last = await Otp.findOne({ channel, target, purpose }).sort('-createdAt').lean();
  if (last) {
    const wait = Math.ceil((last.lastSentAt.getTime() + cfg.resendCooldownSeconds * 1000 - now) / 1000);
    if (wait > 0) throw new HttpError(429, `Please wait ${wait}s before requesting another code`, { retryAfter: wait });
  }
  const recent = await Otp.countDocuments({ channel, target, purpose, createdAt: { $gt: new Date(now - 3600_000) } });
  if (recent >= cfg.maxResendsPerHour) throw new HttpError(429, 'Too many codes requested. Try again in an hour.', { retryAfter: 3600 });

  // Only the newest code is valid.
  await Otp.deleteMany({ channel, target, purpose, consumedAt: { $exists: false } });
  const code = randomOtp(cfg.length);
  const doc = await Otp.create({ channel, target, purpose, codeHash: hashCode(code, channel, target, purpose), maxAttempts: cfg.maxAttempts, expiresAt: new Date(now + cfg.expiryMinutes * 60_000), ip });

  let result;
  if (channel === 'email') {
    if (cfg.emailProvider === 'console') {
      if (env.isProd) result = { ok: false, error: 'The console provider is for development only and is disabled in production.' };
      else { console.log(`[otp:dev] email ${target} code ${code}`); result = { ok: true, dev: true }; }
    } else {
      result = await sendTemplate(purpose === 'register' ? 'registerOtp' : 'emailVerification', target, { otp: code, expiryMinutes: cfg.expiryMinutes, name: name || 'there' }, { force: false });
      if (result.skipped) result = { ok: false, error: 'Email delivery is disabled. Enable and configure SMTP in Admin → Email.' };
    }
  } else result = await sendPhoneOtp(target, code);

  if (!result.ok) {
    await Otp.deleteOne({ _id: doc._id });
    throw new HttpError(502, `We could not send the code: ${result.error || 'delivery failed'}`);
  }
  return { sent: true, channel, expiresIn: cfg.expiryMinutes * 60, resendIn: cfg.resendCooldownSeconds, devDelivery: !!result.dev };
}

export async function verifyOtp({ channel, target, purpose = 'register', code }) {
  target = await normalizeTarget(channel, target);
  const rec = await Otp.findOne({ channel, target, purpose, consumedAt: { $exists: false } }).sort('-createdAt').select('+codeHash');
  if (!rec || rec.expiresAt < new Date()) throw bad('This code has expired. Request a new one.');
  if (rec.attempts >= rec.maxAttempts) { await Otp.deleteOne({ _id: rec._id }); throw new HttpError(429, 'Too many incorrect attempts. Request a new code.'); }
  const ok = safeEqual(rec.codeHash, hashCode(String(code || '').trim(), channel, target, purpose));
  if (!ok) {
    const upd = await Otp.findOneAndUpdate({ _id: rec._id, consumedAt: { $exists: false } }, { $inc: { attempts: 1 } }, { new: true });
    const left = (upd?.maxAttempts ?? rec.maxAttempts) - (upd?.attempts ?? rec.attempts + 1);
    throw bad(left > 0 ? `Incorrect code. ${left} attempt${left === 1 ? '' : 's'} left.` : 'Too many incorrect attempts. Request a new code.');
  }
  // Atomic consume: a code can be used once.
  const used = await Otp.findOneAndUpdate({ _id: rec._id, consumedAt: { $exists: false } }, { consumedAt: new Date() });
  if (!used) throw bad('This code has already been used.');
  const token = jwt.sign({ typ: 'otp', oid: String(rec._id), channel, target, purpose }, env.jwtSecret, { expiresIn: '20m' });
  return { verified: true, token, target };
}

/** Validates a verification token for registration and marks it redeemed (single use). */
export async function redeemToken(token, { channel, target, purpose = 'register' }) {
  let p;
  try { p = jwt.verify(token, env.jwtSecret); } catch { throw bad(`Your ${channel} verification expired. Please verify again.`); }
  const normalized = await normalizeTarget(channel, target);
  if (p.typ !== 'otp' || p.channel !== channel || p.target !== normalized || p.purpose !== purpose) throw bad(`The ${channel} verification does not match.`);
  const r = await Otp.findOneAndUpdate({ _id: p.oid, consumedAt: { $exists: true }, redeemedAt: { $exists: false } }, { redeemedAt: new Date() });
  if (!r) throw bad(`Your ${channel} verification was already used. Please verify again.`);
  return normalized;
}
