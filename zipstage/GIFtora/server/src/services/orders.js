import crypto from 'node:crypto';
import { Product, Order, Coupon } from '../models/index.js';
import { getGroup, paymentConfig } from './settings.js';
import { createRazorpayOrder, fetchPayment } from './razorpay.js';
import { notifyCustomer, notifyAdmin, fire, money, siteUrl } from './notify.js';
import { HttpError, bad } from '../utils/http.js';
import { round2 } from '../utils/helpers.js';

export async function evaluateCoupon(code, subtotal) {
  const c = await Coupon.findOne({ code: String(code || '').trim().toUpperCase(), active: true });
  const now = new Date();
  if (!c || (c.startsAt && c.startsAt > now) || (c.expiresAt && c.expiresAt < now) || (c.usageLimit && c.usedCount >= c.usageLimit)) throw bad('Coupon is invalid or expired');
  if (subtotal < c.minOrder) throw bad(`Minimum order value for this coupon is ₹${c.minOrder}`);
  const raw = c.type === 'percentage' ? (subtotal * c.value) / 100 : c.value;
  const discount = round2(Math.min(subtotal, c.maxDiscount ? Math.min(raw, c.maxDiscount) : raw));
  return { coupon: c, discount };
}

/** Server-side pricing. The client only sends product ids, denominations and quantities. */
export async function priceCart(items, couponCode) {
  if (!Array.isArray(items) || !items.length) throw bad('Your cart is empty');
  if (items.length > 30) throw bad('Too many items in cart');
  const checkout = await getGroup('checkout');
  const lines = [];
  let subtotal = 0;
  for (const item of items) {
    const p = await Product.findOne({ _id: item.productId, active: true });
    if (!p) throw bad('A product in your cart is no longer available');
    const denomination = Number(item.denomination || p.price);
    const activeVariants = (p.variants || []).filter(v => v.active);
    const variant = activeVariants.find(v => v.value === denomination);
    const allowed = activeVariants.length ? activeVariants.map(v => v.value) : p.denominations || [];
    if (!(denomination > 0) || !(allowed.includes(denomination) || (p.price > 0 && denomination === p.price))) throw bad(`Invalid amount selected for ${p.name}`);
    const quantity = Math.max(1, Math.min(checkout.maxQtyPerItem || 10, parseInt(item.quantity) || 1));
    if (variant && variant.stock >= 0 && variant.stock < quantity) throw bad(`${p.name} (₹${denomination}) is out of stock`);
    if (p.stock < quantity) throw bad(`${p.name} is out of stock`);
    const unitPrice = round2(denomination * (1 - (p.discount || 0) / 100));
    subtotal += unitPrice * quantity;
    lines.push({ product: p._id, name: p.name, image: p.image, quantity, unitPrice, denomination, recipientEmail: String(item.recipientEmail || '').slice(0, 200), recipientName: String(item.recipientName || '').slice(0, 120) });
  }
  subtotal = round2(subtotal);
  if (checkout.minOrder && subtotal < checkout.minOrder) throw bad(`Minimum order value is ₹${checkout.minOrder}`);
  let discount = 0, coupon = null;
  if (couponCode && checkout.couponsEnabled) { const r = await evaluateCoupon(couponCode, subtotal); discount = r.discount; coupon = r.coupon; }
  const taxable = round2(subtotal - discount);
  const shipping = checkout.deliveryFee && !(checkout.freeDeliveryAbove > 0 && subtotal >= checkout.freeDeliveryAbove) ? checkout.deliveryFee : 0;
  let tax = 0;
  if (checkout.taxEnabled && checkout.taxRate > 0) tax = round2(checkout.taxInclusive ? taxable - taxable / (1 + checkout.taxRate / 100) : (taxable * checkout.taxRate) / 100);
  const total = round2(taxable + shipping + (checkout.taxEnabled && !checkout.taxInclusive ? tax : 0));
  return { lines, subtotal, discount, tax, shipping, total, coupon };
}

const newOrderNumber = () => 'GIF-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + crypto.randomInt(1000, 9999);

export async function createOrder(user, body) {
  const pay = await paymentConfig();
  if (!pay.online) throw new HttpError(409, 'Online payments are currently unavailable. Please send an enquiry instead.', { code: 'ONLINE_PAYMENTS_DISABLED' });
  const priced = await priceCart(body.items, body.couponCode);
  let order;
  for (let i = 0; i < 3 && !order; i++) {
    try {
      order = await Order.create({
        orderNumber: newOrderNumber(), user: user._id, customer: { name: user.name, email: user.email, phone: user.phone },
        items: priced.lines, subtotal: priced.subtotal, discount: priced.discount, tax: priced.tax, shipping: priced.shipping, total: priced.total,
        couponCode: priced.coupon?.code, paymentMethod: 'razorpay', paymentStatus: 'pending', paymentMode: pay.mode, orderStatus: 'pending',
        giftMessage: String(body.giftMessage || '').slice(0, 500), notes: String(body.notes || '').slice(0, 500),
        history: [{ status: 'pending', note: 'Order created, awaiting payment' }],
      });
    } catch (e) { if (e.code !== 11000 || i === 2) throw e; }
  }
  return startPayment(order, pay);
}

/** Creates a Razorpay order for an unpaid order. Never exposes the key secret. */
export async function startPayment(order, pay) {
  pay = pay || await paymentConfig();
  if (!pay.online) throw new HttpError(409, 'Online payments are currently unavailable.', { code: 'ONLINE_PAYMENTS_DISABLED' });
  if (order.paymentStatus === 'paid') throw bad('This order is already paid');
  let rzp;
  try {
    rzp = await createRazorpayOrder(pay, { amountInr: order.total, receipt: `${order.orderNumber}-${(order.payment?.attempts || 0) + 1}`.slice(0, 40), notes: { orderNumber: order.orderNumber } });
  } catch (e) {
    if (order.paymentStatus === 'pending' && !order.payment?.razorpayOrderId) await Order.deleteOne({ _id: order._id });
    throw new HttpError(502, `Payment could not be started: ${e.message}`);
  }
  order.payment = { ...(order.payment?.toObject?.() || order.payment || {}), razorpayOrderId: rzp.id, amount: order.total, attempts: (order.payment?.attempts || 0) + 1, failureReason: undefined };
  order.paymentStatus = 'created'; order.paymentMode = pay.mode;
  await order.save();
  return { order, checkout: { keyId: pay.keyId, razorpayOrderId: rzp.id, amount: Math.round(order.total * 100), currency: 'INR', name: order.customer.name, email: order.customer.email, contact: order.customer.phone || '' } };
}

const itemsList = o => o.items.map(i => `• ${i.name} (₹${i.denomination}) × ${i.quantity}`).join('\n');
const baseVars = o => ({ name: o.customer?.name || 'there', orderNumber: o.orderNumber, total: money(o.total), itemsList: itemsList(o), orderUrl: siteUrl(`/orders/${o._id}`), retryUrl: siteUrl(`/orders/${o._id}`) });

/** Idempotent. Called only after server-side signature verification or a verified webhook. */
export async function markPaid(orderId, { paymentId, signature, cfg }) {
  const rzpPayment = cfg ? await fetchPayment(cfg, paymentId).catch(() => null) : null;
  const details = rzpPayment ? { method: rzpPayment.method, bank: rzpPayment.bank, vpa: rzpPayment.vpa, cardLast4: rzpPayment.card?.last4, cardNetwork: rzpPayment.card?.network } : {};
  let order;
  try {
    order = await Order.findOneAndUpdate(
      { _id: orderId, paymentStatus: { $ne: 'paid' } },
      { $set: { paymentStatus: 'paid', orderStatus: 'confirmed', 'payment.razorpayPaymentId': paymentId, 'payment.razorpaySignature': signature || undefined, 'payment.paidAt': new Date(), 'payment.failureReason': null, ...Object.fromEntries(Object.entries(details).filter(([, v]) => v).map(([k, v]) => ['payment.' + k, v])) },
        $push: { history: { status: 'confirmed', note: 'Payment verified', by: 'system' } } },
      { new: true });
  } catch (e) { if (e.code === 11000) throw new HttpError(409, 'This payment has already been recorded'); throw e; }
  if (!order) return { order: await Order.findById(orderId), duplicate: true };

  // First successful processing only: side effects.
  if (order.couponCode && !order.couponCounted) { await Coupon.updateOne({ code: order.couponCode }, { $inc: { usedCount: 1 } }); await Order.updateOne({ _id: order._id }, { couponCounted: true }); }
  for (const i of order.items) {
    await Product.updateOne({ _id: i.product }, { $inc: { stock: -i.quantity, sold: i.quantity } });
    await Product.updateOne({ _id: i.product, 'variants.value': i.denomination, 'variants.stock': { $gte: 0 } }, { $inc: { 'variants.$.stock': -i.quantity } });
  }
  const vars = { ...baseVars(order), paymentId };
  fire(notifyCustomer('orderConfirmation', { email: order.customer.email, phone: order.customer.phone, vars }));
  fire(notifyCustomer('paymentSuccess', { email: order.customer.email, phone: order.customer.phone, vars }));
  fire(notifyAdmin('newOrder', { title: `New paid order ${order.orderNumber}`, details: `${order.customer.name} (${order.customer.email})\nTotal: ${money(order.total)}\n${itemsList(order)}` }));
  return { order, duplicate: false };
}

export async function markFailed(orderId, { reason, paymentId, cancelled = false }) {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, paymentStatus: { $nin: ['paid', 'refunded'] } },
    { $set: { paymentStatus: cancelled ? 'cancelled' : 'failed', 'payment.failureReason': String(reason || (cancelled ? 'Payment cancelled by customer' : 'Payment failed')).slice(0, 300) }, $push: { history: { status: cancelled ? 'payment cancelled' : 'payment failed', note: String(reason || '').slice(0, 200), by: 'system' } } },
    { new: true });
  if (order && !cancelled) {
    const vars = { ...baseVars(order), reason: order.payment.failureReason };
    fire(notifyCustomer('paymentFailed', { email: order.customer.email, phone: order.customer.phone, vars }));
    fire(notifyAdmin('paymentFailed', { title: `Payment failed: ${order.orderNumber}`, details: `${order.customer.name} — ${money(order.total)}\n${order.payment.failureReason}` }));
  }
  return order;
}

export async function changeOrderStatus(order, { orderStatus, paymentStatus, deliveryStatus, note }, by) {
  const prev = order.orderStatus;
  if (paymentStatus && paymentStatus !== order.paymentStatus) {
    order.paymentStatus = paymentStatus;
    order.history.push({ status: `payment ${paymentStatus}`, note, by });
  }
  if (deliveryStatus) order.deliveryStatus = deliveryStatus;
  if (orderStatus && orderStatus !== prev) {
    order.orderStatus = orderStatus;
    if (orderStatus === 'refunded') order.paymentStatus = 'refunded';
    order.history.push({ status: orderStatus, note, by });
  }
  await order.save();
  if (orderStatus && orderStatus !== prev) {
    fire(notifyCustomer('orderStatus', { email: order.customer.email, phone: order.customer.phone, vars: { ...baseVars(order), status: orderStatus, note: note || '' } }));
  }
  return order;
}
export { baseVars };
