import { Router } from 'express';
import { User, Order } from '../../models/index.js';
import { requirePerm } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/async.js';
import { notFound, bad } from '../../utils/http.js';
import { escapeRegex, paginate } from '../../utils/helpers.js';
import { toCsv, sendCsv } from '../../utils/csv.js';
import { audit } from '../../services/audit.js';

const r = Router();
const filter = qs => {
  const q = { role: 'customer' };
  if (qs.search) { const re = new RegExp(escapeRegex(String(qs.search).slice(0, 60)), 'i'); q.$or = [{ name: re }, { email: re }, { phone: re }]; }
  if (qs.status) q.isActive = qs.status === 'active';
  return q;
};
r.get('/customers', requirePerm('customers.view'), asyncHandler(async (req, res) => {
  const out = await paginate(User, filter(req.query), { page: req.query.page, limit: req.query.limit || 20, select: '-wishlist -addresses' });
  const stats = await Order.aggregate([{ $match: { user: { $in: out.items.map(u => u._id) }, paymentStatus: { $in: ['paid', 'offline'] } } }, { $group: { _id: '$user', orders: { $sum: 1 }, spent: { $sum: '$total' } } }]).catch(() => []);
  const m = Object.fromEntries(stats.map(s => [String(s._id), s]));
  out.items = out.items.map(u => ({ ...u, orders: m[String(u._id)]?.orders || 0, spent: m[String(u._id)]?.spent || 0 }));
  res.json(out);
}));
r.get('/customers/export', requirePerm('customers.view', 'reports.view'), asyncHandler(async (req, res) => {
  const rows = await User.find(filter(req.query)).sort('-createdAt').limit(10000).lean();
  sendCsv(res, 'customers', toCsv(rows, [{ label: 'Name', value: 'name' }, { label: 'Email', value: 'email' }, { label: 'Phone', value: 'phone' }, { label: 'Email verified', value: 'emailVerified' }, { label: 'Phone verified', value: 'phoneVerified' }, { label: 'Active', value: 'isActive' }, { label: 'Joined', value: 'createdAt' }]));
}));
r.get('/customers/:id', requirePerm('customers.view'), asyncHandler(async (req, res) => {
  const u = await User.findOne({ _id: req.params.id, role: 'customer' }).select('-wishlist').lean();
  if (!u) throw notFound('Customer not found');
  const orders = await Order.find({ user: u._id }).sort('-createdAt').limit(50).select('orderNumber total orderStatus paymentStatus createdAt').lean();
  res.json({ ...u, ordersList: orders });
}));
r.patch('/customers/:id', requirePerm('customers.manage'), asyncHandler(async (req, res) => {
  const u = await User.findOne({ _id: req.params.id, role: 'customer' });
  if (!u) throw notFound('Customer not found');
  if (typeof req.body.isActive === 'boolean') u.isActive = req.body.isActive;
  if (typeof req.body.emailVerified === 'boolean') u.emailVerified = req.body.emailVerified;
  if (typeof req.body.phoneVerified === 'boolean') u.phoneVerified = req.body.phoneVerified;
  await u.save();
  await audit(req, 'customers.update', 'Customer', u._id, `${u.isActive ? 'Updated' : 'Disabled'} customer ${u.email}`);
  res.json(u);
}));
export default r;
