import crypto from 'node:crypto';
import { env } from '../config/env.js';

const key = () => crypto.createHash('sha256').update(env.encryptionKey || `giftora:${env.jwtSecret}`).digest();
const PREFIX = 'enc:v1:';
export const MASK = '********';

/** AES-256-GCM encryption for credentials stored in the database. */
export function encrypt(plain) {
  if (plain === undefined || plain === null || plain === '') return '';
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([c.update(String(plain), 'utf8'), c.final()]);
  return PREFIX + Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64');
}
export function decrypt(value) {
  if (!value || typeof value !== 'string' || !value.startsWith(PREFIX)) return value || '';
  try {
    const raw = Buffer.from(value.slice(PREFIX.length), 'base64');
    const d = crypto.createDecipheriv('aes-256-gcm', key(), raw.subarray(0, 12));
    d.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString('utf8');
  } catch {
    return '';
  }
}
export const isEncrypted = v => typeof v === 'string' && v.startsWith(PREFIX);

export const hmac = (data, secret = env.jwtSecret) => crypto.createHmac('sha256', secret).update(String(data)).digest('hex');
export const sha256 = data => crypto.createHash('sha256').update(String(data)).digest('hex');
export function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('hex');
/** Cryptographically secure numeric OTP of the given length. */
export function randomOtp(length = 6) {
  let out = '';
  while (out.length < length) out += crypto.randomInt(0, 10);
  return out;
}
