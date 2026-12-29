import rateLimit from 'express-rate-limit';
import { HttpError } from '../utils/http.js';
import { getGroup } from '../services/settings.js';

const base = { standardHeaders: true, legacyHeaders: false, message: { message: 'Too many requests. Please try again shortly.' } };
export const apiLimiter = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 1000 });
export const authLimiter = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 30 });
export const writeLimiter = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 40 }); // public forms (enquiries, newsletter)

// Per-IP OTP request limit. The hourly cap is read from Admin → OTP settings.
const hits = new Map();
export async function otpIpLimiter(req, res, next) {
  try {
    const { ratePerIpPerHour } = await getGroup('otp');
    const now = Date.now();
    const list = (hits.get(req.ip) || []).filter(t => now - t < 3600_000);
    if (list.length >= ratePerIpPerHour) return next(new HttpError(429, 'Too many OTP requests from this network. Try again later.'));
    list.push(now); hits.set(req.ip, list);
    if (hits.size > 5000) for (const [k, v] of hits) if (!v.some(t => now - t < 3600_000)) hits.delete(k);
    next();
  } catch (e) { next(e); }
}

// Failed-login tracker per email (in memory; resets on restart).
const fails = new Map();
export const loginGuard = {
  check(email) { const f = fails.get(email); if (f && f.until > Date.now()) throw new HttpError(429, 'Too many failed attempts. Try again in a few minutes.'); },
  fail(email) { const f = fails.get(email) || { n: 0 }; f.n++; if (f.n >= 8) { f.until = Date.now() + 10 * 60_000; f.n = 0; } fails.set(email, f); },
  ok(email) { fails.delete(email); },
};
