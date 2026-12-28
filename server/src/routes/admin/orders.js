import { Router } from 'express';
import { Order } from '../../models/index.js';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '../../models/index.js';
import { requirePerm } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/async.js';
import { bad, notFound } from '../../utils/http.js';
import { escapeRegex, paginate } from '../../utils/helpers.js';
import { toCsv, sendCsv } from '../../utils/csv.js';
import { changeOrderStatus } from '../../services/orders.js';
import { audit } from '../../services/audit.js';

const r = Router();
const strip = o => { const x = o.toObject ? o.toObject() : o; if (x.payment) delete x.payment.razorpaySignature; return x; };

export function orderFilter(qs) {
  const q = {};
  if (qs.status) q.orderStatus = String(qs.status);
  if (qs.paymentStatus) q.paymentStatus = String(qs.paymentStatus);
  if (qs.source === 'enquiry') q.paymentMethod = 'enquiry'; else if (qs.source === 'online') q.paymentMethod = { $ne: 'enquiry' };
  if (qs.search) { const re = new RegExp(escapeRegex(String(qs.search).slice(0, 60)), 'i'); q.$or = [{ orderNumber: re }, { 'customer.name': re }, { 'customer.email': re }, { 'customer.phone': re }]; }
  if (qs.from || qs.to) { q.createdAt = {}; if (qs.from) q.createdAt.$gte = new Date(qs.from); if (qs.to) q.createdAt.$lte = new Date(new Date(qs.to).getTime() + 86400000 - 1); }
  if (qs.minTotal || qs.maxTotal) { q.total = {}; if (qs.minTotal) q.total.$gte = Number(qs.minTotal); if (qs.maxTotal) q.total.$lte = Number(qs.maxTotal); }
  return q;
}

r.get('/orders', requirePerm('orders.view'), asyncHandler(async (req, res) => {
  const out = await paginate(Order, orderFilter(req.query), { page: req.query.page, limit: req.query.limit || 20, select: '-payment.razorpaySignature -internalNotes -history' });
  res.json(out);
}));
r.get('/orders/export', requirePerm('orders.view', 'reports.view'), asyncHandler(async (req, res) => {
  const rows = await Order.find(orderFilter(req.query)).sort('-createdAt').limit(10000).lean();
  sendCsv(res, 'orders', toCsv(rows, [
    { label: 'Order', value: 'orderNumber' }, { label: 'Date', value: 'createdAt' }, { label: 'Customer', value: o => o.customer?.name }, { label: 'Email', value: o => o.customer?.email }, { label: 'Phone', value: o => o.customer?.phone },
    { label: 'Items', value: o => o.items.map(i => `${i.name} x${i.quantity}`).join('; ') }, { label: 'Subtotal', value: 'subtotal' }, { label: 'Discount', value: 'discount' }, { label: 'Tax', value: 'tax' }, { label: 'Total', value: 'total' },
    { label: 'Order status', value: 'orderStatus' }, { label: 'Payment status', value: 'paymentStatus' }, { label: 'Payment ID', value: o => o.payment?.razorpayPaymentId }, { label: 'Coupon', value: 'couponCode' },
  ]));
}));
r.get('/orders/:id', requirePerm('orders.view'), asyncHandler(async (req, res) => {
  const o = await Order.findById(req.params.id).populate('user', 'name email phone emailVerified phoneVerified createdAt');
  if (!o) throw notFound('Order not found');
  res.json(strip(o));
}));
r.patch('/orders/:id', requirePerm('orders.manage'), asyncHandler(async (req, res) => {
  const { orderStatus, paymentStatus, deliveryStatus, note } = req.body;
  if (orderStatus && !ORDER_STATUSES.includes(orderStatus)) throw bad('Invalid order status');
  if (paymentStatus && !PAYMENT_STATUSES.includes(paymentStatus)) throw bad('Invalid payment status');
  const o = await Order.findById(req.params.id);
  if (!o) throw notFound('Order not found');
  const before = { orderStatus: o.orderStatus, paymentStatus: o.paymentStatus };
  await changeOrderStatus(o, { orderStatus, paymentStatus, deliveryStatus, note: String(note || '').slice(0, 300) }, req.user.name);
  await audit(req, 'orders.update', 'Order', o._id, `Order ${o.orderNumber}: ${before.orderStatus}→${o.orderStatus}, payment ${before.paymentStatus}→${o.paymentStatus}`);
  res.json(strip(o));
}));
r.post('/orders/:id/notes', requirePerm('orders.manage'), asyncHandler(async (req, res) => {
  const text = String(req.body.text || '').trim().slice(0, 1000);
  if (!text) throw bad('Write a note first');
  const o = await Order.findByIdAndUpdate(req.params.id, { $push: { internalNotes: { text, by: req.user.name } } }, { new: true });
  if (!o) throw notFound('Order not found');
  await audit(req, 'orders.note', 'Order', o._id, `Note added on ${o.orderNumber}`);
  res.json(strip(o));
}));
export default r;
