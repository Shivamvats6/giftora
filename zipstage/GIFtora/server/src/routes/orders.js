import { Router } from 'express';
import { Order } from '../models/index.js';
import { protect, userPermissions } from '../middleware/auth.js';
import { asyncHandler } from '../utils/async.js';
import { HttpError, bad, notFound } from '../utils/http.js';
import { createOrder, startPayment, markPaid, markFailed, priceCart } from '../services/orders.js';
import { paymentConfig } from '../services/settings.js';
import { verifyCheckoutSignature, verifyWebhookSignature } from '../services/razorpay.js';
import { authLimiter } from './limiters.js';
import { getGroup } from '../services/settings.js';

// Customer-visible projection: never include signatures or internal notes.
const view = o => {
  const x = o.toObject ? o.toObject() : o;
  delete x.internalNotes; delete x.payment?.razorpaySignature; delete x.__v;
  return x;
};
async function ownOrder(req, id) {
  const o = await Order.findOne({ _id: id, user: req.user._id });
  if (!o) throw notFound('Order not found');
  return o;
}

export const ordersRouter = Router();
const r = ordersRouter;
r.use(protect);

// Price preview for the checkout summary (server is the source of truth for totals).
r.post('/quote', asyncHandler(async (req, res) => {
  const p = await priceCart(req.body.items, req.body.couponCode);
  res.json({ subtotal: p.subtotal, discount: p.discount, tax: p.tax, shipping: p.shipping, total: p.total, couponCode: p.coupon?.code });
}));

r.post('/', authLimiter, asyncHandler(async (req, res) => {
  const { order, checkout } = await createOrder(req.user, req.body);
  res.status(201).json({ message: 'Order created', order: view(order), checkout });
}));
// Orders that came from a completed enquiry are shown under Enquiries, so they are left out here to avoid duplicates.
r.get('/my', asyncHandler(async (req, res) => res.json((await Order.find({ user: req.user._id, enquiry: { $exists: false } }).sort('-createdAt').limit(200)).map(view))));
r.get('/:id', asyncHandler(async (req, res) => {
  const perms = await userPermissions(req.user);
  const o = perms.includes('*') || perms.includes('orders.view') ? await Order.findById(req.params.id) : await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!o) throw notFound('Order not found');
  res.json(view(o));
}));
r.post('/:id/pay', authLimiter, asyncHandler(async (req, res) => {
  const o = await ownOrder(req, req.params.id);
  if (['cancelled', 'refunded'].includes(o.orderStatus)) throw bad('This order can no longer be paid');
  const { order, checkout } = await startPayment(o);
  res.json({ order: view(order), checkout });
}));
r.post('/:id/cancel', asyncHandler(async (req, res) => {
  const o = await ownOrder(req, req.params.id);
  if (o.paymentStatus === 'paid') throw bad('Paid orders cannot be cancelled online. Please contact support.');
  o.orderStatus = 'cancelled'; o.history.push({ status: 'cancelled', note: 'Cancelled by customer', by: req.user.name }); await o.save();
  res.json(view(o));
}));

// ---- Payments ----
export const paymentsRouter = Router();
const p = paymentsRouter;

p.post('/verify', protect, authLimiter, asyncHandler(async (req, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const order = await ownOrder(req, orderId);
  if (order.paymentStatus === 'paid') return res.json({ verified: true, duplicate: true, order: view(order) });
  if (!razorpay_order_id || order.payment?.razorpayOrderId !== razorpay_order_id) throw bad('Payment does not match this order');
  const cfg = await paymentConfig(order.paymentMode);
  if (!verifyCheckoutSignature(cfg, razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
    await markFailed(order._id, { reason: 'Payment signature verification failed', paymentId: razorpay_payment_id });
    throw bad('We could not verify this payment. If money was deducted it will be reviewed by our team.');
  }
  const { order: paid, duplicate } = await markPaid(order._id, { paymentId: razorpay_payment_id, signature: razorpay_signature, cfg });
  res.json({ verified: true, duplicate, order: view(paid) });
}));
p.post('/failed', protect, asyncHandler(async (req, res) => {
  const order = await ownOrder(req, req.body.orderId);
  const o = await markFailed(order._id, { reason: String(req.body.reason || '').slice(0, 300), paymentId: req.body.razorpay_payment_id });
  res.json({ order: view(o || order) });
}));
p.post('/cancelled', protect, asyncHandler(async (req, res) => {
  const order = await ownOrder(req, req.body.orderId);
  const o = await markFailed(order._id, { cancelled: true });
  res.json({ order: view(o || order) });
}));

// Razorpay server-to-server webhook (configure in Razorpay dashboard → Webhooks). Signature is mandatory.
export async function razorpayWebhook(req, res) {
  const sig = req.get('x-razorpay-signature');
  const pay = await getGroup('payment');
  const secrets = [pay.test.webhookSecret, pay.live.webhookSecret].filter(Boolean);
  if (!secrets.some(s => verifyWebhookSignature(s, req.rawBody, sig))) return res.status(400).json({ message: 'Invalid signature' });
  const ev = req.body?.event;
  const payment = req.body?.payload?.payment?.entity;
  const rzpOrderId = payment?.order_id || req.body?.payload?.order?.entity?.id;
  const order = rzpOrderId && await Order.findOne({ 'payment.razorpayOrderId': rzpOrderId });
  if (order) {
    const mode = order.paymentMode;
    if ((ev === 'payment.captured' || ev === 'order.paid') && payment?.id && Math.round(order.total * 100) === payment.amount) await markPaid(order._id, { paymentId: payment.id, cfg: await paymentConfig(mode) });
    else if (ev === 'payment.failed') await markFailed(order._id, { reason: payment?.error_description || 'Payment failed', paymentId: payment?.id });
  }
  res.json({ received: true });
}
