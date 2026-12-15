import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { User, Product } from '../models/index.js';
import { protect, signToken, userPermissions, isStaff } from '../middleware/auth.js';
import { check, passwordRule } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async.js';
import { HttpError, bad } from '../utils/http.js';
import { normalizePhone } from '../utils/helpers.js';
import { randomToken, sha256 } from '../utils/crypto.js';
import { getGroup } from '../services/settings.js';
import { sendOtp, verifyOtp, redeemToken } from '../services/otp.js';
import { sendTemplate } from '../services/email/index.js';
import { notifyCustomer, notifyAdmin, fire, siteUrl } from '../services/notify.js';
import { authLimiter, otpIpLimiter, loginGuard } from './limiters.js';

const r = Router();
export const wishlistRouter = Router();
const w = wishlistRouter;

export async function safeUser(u) {
  return { id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role, emailVerified: u.emailVerified, phoneVerified: u.phoneVerified, permissions: isStaff(u) ? await userPermissions(u) : undefined };
}
const session = async u => ({ token: signToken(u), user: await safeUser(u) });

// ---- OTP ----
r.post('/otp/send', otpIpLimiter, asyncHandler(async (req, res) => {
  const b = check(req.body, { channel: { enum: ['email', 'phone'], required: true }, target: { required: true, label: 'Email or mobile' }, name: { max: 100 } });
  res.json(await sendOtp({ ...b, purpose: 'register', ip: req.ip }));
}));
r.post('/otp/verify', authLimiter, asyncHandler(async (req, res) => {
  const b = check(req.body, { channel: { enum: ['email', 'phone'], required: true }, target: { required: true }, code: { required: true, label: 'Code', max: 10 } });
  res.json(await verifyOtp({ ...b, purpose: 'register' }));
}));

// ---- Registration ----
r.post('/register', authLimiter, asyncHandler(async (req, res) => {
  const b = check(req.body, { name: { required: true, label: 'Name', max: 100 }, email: { type: 'email', required: true, label: 'Email' }, phone: { label: 'Mobile number', max: 20 }, password: passwordRule, emailToken: {}, phoneToken: {} });
  const [otp, wa] = await Promise.all([getGroup('otp'), getGroup('whatsapp')]);
  const needEmail = otp.emailEnabled && otp.requireEmailVerification;
  const needPhone = otp.phoneEnabled && otp.requirePhoneVerification;
  const phone = b.phone ? normalizePhone(b.phone, wa.defaultCountryCode) : '';
  if (b.phone && !phone) throw bad('Enter a valid mobile number');
  if (needPhone && !phone) throw bad('Mobile number is required');
  if (needEmail && !b.emailToken) throw bad('Verify your email with the OTP before registering');
  if (needPhone && !b.phoneToken) throw bad('Verify your mobile number with the OTP before registering');
  if (await User.exists({ email: b.email })) throw new HttpError(409, 'This email is already registered');
  if (phone && (await User.exists({ phone }))) throw new HttpError(409, 'This mobile number is already registered');

  // Tokens are validated and consumed only after every cheap check has passed.
  const emailVerified = !!b.emailToken && (needEmail || otp.emailEnabled) ? !!(await redeemToken(b.emailToken, { channel: 'email', target: b.email })) : false;
  const phoneVerified = !!b.phoneToken && phone && (needPhone || otp.phoneEnabled) ? !!(await redeemToken(b.phoneToken, { channel: 'phone', target: phone })) : false;
  const u = await User.create({ name: b.name, email: b.email, phone: phone || undefined, password: await bcrypt.hash(b.password, 12), emailVerified, phoneVerified, lastLoginAt: new Date() });
  fire(notifyCustomer('registration', { email: u.email, phone: u.phone, vars: { name: u.name, shopUrl: siteUrl('/shop') } }));
  fire(notifyAdmin('newCustomer', { title: 'New customer registered', details: `${u.name}\n${u.email}\n${u.phone || ''}` }));
  res.status(201).json(await session(u));
}));

// ---- Login ----
r.post('/login', authLimiter, asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  loginGuard.check(email);
  const u = await User.findOne({ email }).select('+password');
  const valid = u && (await bcrypt.compare(password, u.password));
  if (!valid) { loginGuard.fail(email); throw new HttpError(401, 'Incorrect email or password'); }
  if (!u.isActive) throw new HttpError(403, 'This account has been disabled. Contact support.');
  loginGuard.ok(email);
  u.lastLoginAt = new Date(); await u.save();
  res.json(await session(u));
}));

r.get('/me', protect, asyncHandler(async (req, res) => res.json({ user: await safeUser(req.user) })));
r.put('/me', protect, asyncHandler(async (req, res) => {
  const b = check(req.body, { name: { label: 'Name', max: 100 } });
  if (b.name) req.user.name = b.name;
  if (Array.isArray(req.body.addresses)) req.user.addresses = req.body.addresses.slice(0, 5).map(a => ({ label: a.label, line1: a.line1, line2: a.line2, city: a.city, state: a.state, pincode: a.pincode }));
  await req.user.save();
  res.json({ user: await safeUser(req.user) });
}));
r.get('/me/profile', protect, asyncHandler(async (req, res) => res.json({ addresses: req.user.addresses || [] })));

r.post('/change-password', protect, authLimiter, asyncHandler(async (req, res) => {
  const b = check(req.body, { currentPassword: { required: true, label: 'Current password' }, newPassword: { ...passwordRule, label: 'New password' } });
  const u = await User.findById(req.user._id).select('+password');
  if (!(await bcrypt.compare(b.currentPassword, u.password))) throw bad('Current password is incorrect');
  u.password = await bcrypt.hash(b.newPassword, 12); u.passwordChangedAt = new Date(); await u.save();
  res.json({ message: 'Password updated', ...(await session(u)) });
}));

// ---- Verify an existing account's email/phone ----
r.post('/me/verify/send', protect, otpIpLimiter, asyncHandler(async (req, res) => {
  const { channel } = check(req.body, { channel: { enum: ['email', 'phone'], required: true } });
  const target = channel === 'email' ? req.user.email : req.user.phone;
  if (!target) throw bad('Add a mobile number to your account first');
  res.json(await sendOtp({ channel, target, purpose: 'verify', ip: req.ip, name: req.user.name }));
}));
r.post('/me/verify/confirm', protect, authLimiter, asyncHandler(async (req, res) => {
  const b = check(req.body, { channel: { enum: ['email', 'phone'], required: true }, code: { required: true } });
  await verifyOtp({ channel: b.channel, target: b.channel === 'email' ? req.user.email : req.user.phone, purpose: 'verify', code: b.code });
  req.user[b.channel === 'email' ? 'emailVerified' : 'phoneVerified'] = true; await req.user.save();
  res.json({ user: await safeUser(req.user) });
}));

// ---- Password reset ----
r.post('/forgot', authLimiter, asyncHandler(async (req, res) => {
  const { email } = check(req.body, { email: { type: 'email', required: true, label: 'Email' } });
  const generic = { message: 'If an account exists for this email, a reset link is on its way.' };
  const u = await User.findOne({ email });
  if (!u || !u.isActive) return res.json(generic);
  const token = randomToken(32);
  u.resetTokenHash = sha256(token); u.resetExpires = new Date(Date.now() + 30 * 60_000); await u.save();
  const out = await sendTemplate('passwordReset', u.email, { name: u.name, resetUrl: siteUrl(`/reset-password?token=${token}&email=${encodeURIComponent(u.email)}`), expiryMinutes: 30 });
  if (!out.ok) console.error('[reset] email not sent:', out.error);
  res.json(generic);
}));
r.post('/reset', authLimiter, asyncHandler(async (req, res) => {
  const b = check(req.body, { email: { type: 'email', required: true }, token: { required: true }, password: passwordRule });
  const u = await User.findOne({ email: b.email }).select('+resetTokenHash +resetExpires +password');
  if (!u || !u.resetTokenHash || !u.resetExpires || u.resetExpires < new Date() || u.resetTokenHash !== sha256(b.token)) throw bad('This reset link is invalid or has expired');
  u.password = await bcrypt.hash(b.password, 12); u.passwordChangedAt = new Date(); u.resetTokenHash = undefined; u.resetExpires = undefined; await u.save();
  res.json({ message: 'Password updated. You can sign in now.' });
}));

// ---- Wishlist (synced for signed-in users) ----
w.get('/', protect, asyncHandler(async (req, res) => {
  const u = await User.findById(req.user._id).populate({ path: 'wishlist', match: { active: true } });
  res.json({ items: u.wishlist, ids: u.wishlist.map(p => String(p._id)) });
}));
w.put('/', protect, asyncHandler(async (req, res) => {
  const ids = (Array.isArray(req.body.ids) ? req.body.ids : []).slice(0, 200);
  const valid = await Product.find({ _id: { $in: ids }, active: true }).select('_id');
  req.user.wishlist = valid.map(p => p._id); await req.user.save();
  res.json({ ids: req.user.wishlist.map(String) });
}));
w.post('/:productId', protect, asyncHandler(async (req, res) => {
  if (!(await Product.exists({ _id: req.params.productId }))) throw new HttpError(404, 'Product not found');
  await User.updateOne({ _id: req.user._id }, { $addToSet: { wishlist: req.params.productId } });
  res.json({ message: 'Added to wishlist' });
}));
w.delete('/:productId', protect, asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { wishlist: req.params.productId } });
  res.json({ message: 'Removed from wishlist' });
}));

export default r;
