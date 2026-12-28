import { Router } from 'express';
import { Order, User, Enquiry, Product, ActivityLog, Subscriber } from '../../models/index.js';
import { requirePerm, userPermissions } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/async.js';
import { escapeRegex, paginate } from '../../utils/helpers.js';
import { toCsv, sendCsv } from '../../utils/csv.js';

const r = Router();
const TZ = 'Asia/Kolkata';
const dayKey = f => ({ $dateToString: { format: '%Y-%m-%d', date: f, timezone: TZ } });
const range = qs => {
  const to = qs.to ? new Date(new Date(qs.to).getTime() + 86400000 - 1) : new Date();
  const from = qs.from ? new Date(qs.from) : new Date(to.getTime() - 29 * 86400000);
  from.setHours(0, 0, 0, 0);
  return { from, to };
};
function fillDays(from, to, rows, defaults) {
  const m = Object.fromEntries(rows.map(x => [x._id, x]));
  const out = []; const d = new Date(from);
  while (d <= to && out.length < 400) { const k = d.toLocaleDateString('en-CA', { timeZone: TZ }); out.push({ date: k, ...defaults, ...(m[k] ? { ...m[k], _id: undefined } : {}) }); d.setDate(d.getDate() + 1); }
  return out;
}

async function analytics(from, to) {
  const created = { createdAt: { $gte: from, $lte: to } };
  const paid = { ...created, paymentStatus: { $in: ['paid', 'offline'] } };
  const [rev, byStatus, byPay, top, cust, enq, totals] = await Promise.all([
    Order.aggregate([{ $match: paid }, { $group: { _id: dayKey('$createdAt'), revenue: { $sum: '$total' }, orders: { $sum: 1 } } }]),
    Order.aggregate([{ $match: created }, { $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
    Order.aggregate([{ $match: created }, { $group: { _id: '$paymentStatus', count: { $sum: 1 }, amount: { $sum: '$total' } } }]),
    Order.aggregate([{ $match: paid }, { $unwind: '$items' }, { $group: { _id: '$items.name', quantity: { $sum: '$items.quantity' }, revenue: { $sum: { $multiply: ['$items.unitPrice', '$items.quantity'] } } } }, { $sort: { revenue: -1 } }, { $limit: 8 }]),
    User.aggregate([{ $match: { role: 'customer', ...created } }, { $group: { _id: dayKey('$createdAt'), customers: { $sum: 1 } } }]),
    Enquiry.aggregate([{ $match: created }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([{ $match: paid }, { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 }, discount: { $sum: '$discount' } } }]),
  ]);
  const t = totals[0] || { revenue: 0, orders: 0, discount: 0 };
  return {
    from, to,
    totals: { revenue: t.revenue, paidOrders: t.orders, discount: t.discount, avgOrderValue: t.orders ? t.revenue / t.orders : 0, orders: byStatus.reduce((a, b) => a + b.count, 0), newCustomers: cust.reduce((a, b) => a + b.customers, 0), enquiries: enq.reduce((a, b) => a + b.count, 0) },
    revenueByDay: fillDays(from, to, rev, { revenue: 0, orders: 0 }),
    customersByDay: fillDays(from, to, cust, { customers: 0 }),
    ordersByStatus: byStatus.map(x => ({ status: x._id, count: x.count })),
    paymentsByStatus: byPay.map(x => ({ status: x._id, count: x.count, amount: x.amount })),
    enquiriesByStatus: enq.map(x => ({ status: x._id, count: x.count })),
    topProducts: top.map(x => ({ name: x._id, quantity: x.quantity, revenue: x.revenue })),
  };
}

r.get('/overview', requirePerm('dashboard.view'), asyncHandler(async (req, res) => {
  const { from, to } = range({});
  const [a, products, orders, customers, pendingOrders, newEnquiries, failedPayments, recent, lowStock, activity, subscribers] = await Promise.all([
    analytics(from, to),
    Product.countDocuments(), Order.countDocuments(), User.countDocuments({ role: 'customer' }),
    Order.countDocuments({ orderStatus: { $in: ['pending', 'confirmed', 'processing'] } }),
    Enquiry.countDocuments({ status: 'new' }),
    Order.countDocuments({ paymentStatus: 'failed', createdAt: { $gte: new Date(Date.now() - 7 * 86400000) } }),
    Order.find().sort('-createdAt').limit(8).select('-payment.razorpaySignature -internalNotes -history').lean(),
    Product.find({ active: true, stock: { $lte: 10 } }).select('name stock image').sort('stock').limit(5).lean(),
    ActivityLog.find().sort('-createdAt').limit(8).lean(),
    Subscriber.countDocuments({ active: true }),
  ]);
  const allTime = await Order.aggregate([{ $match: { paymentStatus: { $in: ['paid', 'offline'] } } }, { $group: { _id: null, total: { $sum: '$total' } } }]);
  const perms = await userPermissions(req.user);
  const canLogs = perms.includes('*') || perms.includes('logs.view');
  // Backwards-compatible top-level fields (products, orders, users, revenue, recent) plus the new dashboard payload.
  res.json({ products, orders, users: customers, revenue: allTime[0]?.total || 0, recent, customers, pendingOrders, newEnquiries, failedPayments, subscribers, lowStock, activity: canLogs ? activity : [], period: { from, to }, ...a });
}));
r.get('/reports', requirePerm('reports.view'), asyncHandler(async (req, res) => { const { from, to } = range(req.query); res.json(await analytics(from, to)); }));
r.get('/reports/export', requirePerm('reports.view'), asyncHandler(async (req, res) => {
  const { from, to } = range(req.query);
  const a = await analytics(from, to);
  sendCsv(res, 'sales-report', toCsv(a.revenueByDay, [{ label: 'Date', value: 'date' }, { label: 'Paid orders', value: 'orders' }, { label: 'Revenue', value: 'revenue' }]));
}));
r.get('/payments', requirePerm('orders.view'), asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.status) q.paymentStatus = String(req.query.status);
  if (req.query.search) { const re = new RegExp(escapeRegex(String(req.query.search).slice(0, 60)), 'i'); q.$or = [{ orderNumber: re }, { 'customer.email': re }, { 'payment.razorpayPaymentId': re }, { 'payment.razorpayOrderId': re }]; }
  q.paymentMethod = { $ne: 'demo' };
  res.json(await paginate(Order, q, { page: req.query.page, limit: req.query.limit || 20, select: 'orderNumber customer total paymentStatus paymentMode payment.razorpayOrderId payment.razorpayPaymentId payment.method payment.failureReason payment.paidAt createdAt' }));
}));
r.get('/logs', requirePerm('logs.view'), asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.entity) q.entity = String(req.query.entity);
  if (req.query.search) { const re = new RegExp(escapeRegex(String(req.query.search).slice(0, 60)), 'i'); q.$or = [{ summary: re }, { actorName: re }, { action: re }]; }
  res.json(await paginate(ActivityLog, q, { page: req.query.page, limit: req.query.limit || 25 }));
}));
export default r;
