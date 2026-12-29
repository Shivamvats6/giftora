import crypto from 'node:crypto';
import { Enquiry, Order, Product, ENQUIRY_STATUSES, LEGACY_ENQUIRY_STATUSES } from '../models/index.js';
import { sendTemplate } from './email/index.js';
import { sendTextMessage } from './whatsapp.js';
import { notifyAdmin, fire, money, siteUrl } from './notify.js';
import { bad } from '../utils/http.js';
import { round2 } from '../utils/helpers.js';

/**
 * Enquiry workflow used while online payment is off.
 * new -> in-review -> quote-sent -> confirmed -> processing -> completed (becomes an Order)
 * closed / cancelled end an enquiry without an order.
 */
export const STATUS_META = {
  new: { label: 'Received', tone: 'info', hint: 'We have received your enquiry.' },
  'in-review': { label: 'Under review', tone: 'warning', hint: 'Our team is reviewing your request.' },
  'quote-sent': { label: 'Quote sent', tone: 'orange', hint: 'Your quote is ready. Please check the details below.' },
  confirmed: { label: 'Confirmed', tone: 'info', hint: 'Your order is confirmed.' },
  processing: { label: 'Processing', tone: 'info', hint: 'Your gifts are being prepared.' },
  completed: { label: 'Completed', tone: 'success', hint: 'Your order is complete.' },
  closed: { label: 'Closed', tone: 'neutral', hint: 'This enquiry has been closed.' },
  cancelled: { label: 'Cancelled', tone: 'neutral', hint: 'This enquiry was cancelled.' },
};
export const FLOW = ['new', 'in-review', 'quote-sent', 'confirmed', 'processing', 'completed'];
export const OPEN_STATUSES = ['new', 'in-review', 'quote-sent', 'confirmed', 'processing'];
export const normalizeStatus = s => LEGACY_ENQUIRY_STATUSES[s] || s;
export const statusLabel = s => STATUS_META[normalizeStatus(s)]?.label || String(s || '').replace(/-/g, ' ');
const isFinal = s => ['completed', 'closed', 'cancelled'].includes(normalizeStatus(s));

/** Ready-made messages the team can pick per status and edit before sending. {{name}} {{reference}} {{items}} {{total}} {{email}} are filled in. */
export const TEMPLATES = {
  new: [
    { key: 'received', label: 'Enquiry received', message: 'Hi {{name}}, thank you for your enquiry {{reference}}. We have received your request for:\n{{items}}\n\nOur team will review it and get back to you shortly.' },
  ],
  'in-review': [
    { key: 'reviewing', label: 'We are reviewing', message: 'We are reviewing your enquiry and checking availability for the items you requested. We will update you soon.' },
    { key: 'need-info', label: 'Need more details', message: 'To move ahead with your enquiry we need a few more details: [add the details you need].\n\nPlease reply to this message or contact us on WhatsApp.' },
  ],
  'quote-sent': [
    { key: 'quote', label: 'Quote ready', message: 'Your quote for {{reference}} is ready.\n\nItems:\n{{items}}\n\nTotal: {{total}}\n\nHow to pay: [add bank / UPI / payment details].\n\nReply to confirm and we will proceed as soon as the payment is received.' },
    { key: 'revised-quote', label: 'Revised quote', message: 'We have updated your quote for {{reference}}.\n\nItems:\n{{items}}\n\nNew total: {{total}}\n\nPlease let us know if you would like to go ahead.' },
  ],
  confirmed: [
    { key: 'confirmed', label: 'Order confirmed', message: 'Great news, your order for {{reference}} is confirmed. We will start processing it right away.' },
    { key: 'payment-received', label: 'Payment received', message: 'We have received your payment of {{total}}. Thank you! We are now processing your gifts.' },
  ],
  processing: [
    { key: 'processing', label: 'Preparing your gifts', message: 'Your gifts are being prepared. We will share the delivery details shortly.' },
    { key: 'sent', label: 'Gifts sent by email', message: 'Your gifts have been sent to {{email}}. Please check your inbox, and your spam folder if you do not see it.' },
  ],
  completed: [
    { key: 'delivered', label: 'Delivered, order complete', message: 'Your order is complete and your gifts have been delivered to {{email}}. Thank you for choosing us!' },
  ],
  closed: [
    { key: 'no-response', label: 'No response', message: 'We have not heard back from you, so we are closing this enquiry. You are welcome to send a new enquiry any time.' },
    { key: 'unavailable', label: 'Cannot fulfil right now', message: 'Sorry, we are unable to fulfil this request right now, so we have closed the enquiry. Please contact us if you would like to look at alternatives.' },
  ],
  cancelled: [
    { key: 'cancelled', label: 'Cancelled', message: 'Your enquiry {{reference}} has been cancelled as requested. You can send a new enquiry whenever you are ready.' },
  ],
};

export const itemsText = e => (e.items || []).map(i => `• ${i.name}${i.denomination ? ` (${money(i.denomination)})` : ''} × ${i.quantity}`).join('\n');
export const templateVars = e => ({ name: e.name, reference: e.reference, items: itemsText(e), total: money(e.finalTotal ?? e.estimatedTotal ?? 0), email: e.email });
const fillVars = (text, vars) => String(text || '').replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k) => (vars[k] === undefined ? m : vars[k]));

const newOrderNumber = () => 'GIF-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + crypto.randomInt(1000, 9999);

/** Turns a completed enquiry into a real Order so it shows in Orders, reports and customer history. Idempotent. */
async function createOrderFromEnquiry(e, by) {
  if (e.order) return Order.findById(e.order);
  const lines = [];
  for (const i of e.items || []) {
    const p = i.product ? await Product.findById(i.product).select('image').lean() : null;
    lines.push({ product: i.product, name: i.name, image: p?.image, quantity: i.quantity, unitPrice: i.unitPrice, denomination: i.denomination });
  }
  const subtotal = round2(lines.reduce((a, l) => a + (l.unitPrice || 0) * l.quantity, 0));
  const total = round2(e.finalTotal ?? e.estimatedTotal ?? subtotal);
  let order;
  for (let n = 0; n < 3 && !order; n++) {
    try {
      order = await Order.create({
        orderNumber: newOrderNumber(), user: e.user, customer: { name: e.name, email: e.email, phone: e.phone },
        items: lines, subtotal, discount: 0, tax: 0, shipping: 0, total,
        paymentMethod: 'enquiry', paymentStatus: 'offline', orderStatus: 'completed', deliveryStatus: 'delivered',
        enquiry: e._id, enquiryReference: e.reference, notes: e.paymentNote || '',
        history: [{ status: 'completed', note: `Completed from enquiry ${e.reference}`, by }],
      });
    } catch (x) { if (x.code !== 11000 || n === 2) throw x; }
  }
  for (const l of lines) {
    if (!l.product) continue;
    await Product.updateOne({ _id: l.product }, { $inc: { sold: l.quantity } });
    await Product.updateOne({ _id: l.product, stock: { $gte: l.quantity } }, { $inc: { stock: -l.quantity } });
  }
  e.order = order._id; e.orderNumber = order.orderNumber;
  return order;
}

/**
 * One call for everything the team does on an enquiry: change status, post a message the customer will see,
 * and (optionally) notify by email / WhatsApp. Completed enquiries become Orders.
 */
export async function applyEnquiryUpdate(e, { status, message, templateKey, notifyEmail = true, notifyWhatsapp = false, finalTotal, paymentNote } = {}, by = 'Team') {
  const current = normalizeStatus(e.status);
  const next = status ? normalizeStatus(status) : current;
  if (status && !ENQUIRY_STATUSES.includes(next)) throw bad('Invalid status');
  if (current === 'completed' && next !== 'completed') throw bad('A completed enquiry is final. It already exists as an order.');
  const text = String(message || '').trim().slice(0, 3000);
  const changed = next !== current;
  if (!changed && !text && finalTotal === undefined && paymentNote === undefined) throw bad('Choose a new status or write a message');
  if (finalTotal !== undefined && finalTotal !== '' && finalTotal !== null) {
    const t = Number(finalTotal);
    if (!(t >= 0) || t > 1e8) throw bad('Enter a valid total'); e.finalTotal = round2(t);
  }
  if (paymentNote !== undefined) e.paymentNote = String(paymentNote).slice(0, 500);

  const vars = templateVars(e);
  const body = fillVars(text, vars);
  const channels = [notifyEmail && 'email', notifyWhatsapp && 'whatsapp'].filter(Boolean);
  if (changed || body) {
    e.updates.push({ status: next, title: changed ? `Status: ${statusLabel(next)}` : 'Message from our team', message: body, templateKey: templateKey || undefined, by, channels });
    e.lastUpdateAt = new Date();
  }
  e.status = next;
  if (isFinal(next)) e.closedAt = e.closedAt || new Date(); else e.closedAt = undefined;
  let order = null;
  if (next === 'completed') order = await createOrderFromEnquiry(e, by);
  await e.save();

  // Tell the customer. Failures are recorded for the team, never thrown.
  const delivery = {};
  const trackUrl = e.user ? siteUrl(`/enquiries/${e._id}`) : '';
  const head = changed ? `Status update for enquiry ${e.reference}: ${statusLabel(next)}.` : `A new message about your enquiry ${e.reference} (status: ${statusLabel(next)}).`;
  if (notifyEmail && (changed || body)) {
    delivery.email = await sendTemplate('enquiryUpdate', e.email, { name: e.name, reference: e.reference, statusLabel: statusLabel(next), statusLine: head, message: body || STATUS_META[next]?.hint || '', trackLine: trackUrl ? `See every update here: ${trackUrl}` : '' }, { force: false });
    e.contactLog.push({ channel: 'email', subject: `Update ${e.reference}: ${statusLabel(next)}`, message: (body || head).slice(0, 2000), by, ok: !!delivery.email.ok, error: delivery.email.ok ? undefined : delivery.email.error });
  }
  if (notifyWhatsapp && e.phone && (changed || body)) {
    delivery.whatsapp = await sendTextMessage(e.phone, `${head}\n\n${body || STATUS_META[next]?.hint || ''}${trackUrl ? `\n\n${trackUrl}` : ''}`, 'enquiryUpdate');
    e.contactLog.push({ channel: 'whatsapp', subject: `Update ${e.reference}`, message: (body || head).slice(0, 2000), by, ok: !!delivery.whatsapp.ok, error: delivery.whatsapp.ok ? undefined : delivery.whatsapp.error });
  }
  if (e.contactLog.length) await e.save();
  return { enquiry: e, order, delivery };
}

/** What a customer may see. Internal notes and the contact log are never included. */
export function customerView(e) {
  const x = e.toObject ? e.toObject() : e;
  const status = normalizeStatus(x.status);
  return {
    _id: x._id, reference: x.reference, status, statusLabel: statusLabel(status), hint: STATUS_META[status]?.hint,
    name: x.name, email: x.email, phone: x.phone, company: x.company, message: x.message, quantity: x.quantity, budget: x.budget, source: x.source,
    items: (x.items || []).map(i => ({ name: i.name, denomination: i.denomination, quantity: i.quantity, unitPrice: i.unitPrice })),
    estimatedTotal: x.estimatedTotal, finalTotal: x.finalTotal, orderNumber: x.orderNumber,
    updates: (x.updates || []).map(u => ({ status: normalizeStatus(u.status), statusLabel: statusLabel(u.status), title: u.title, message: u.message, at: u.at })),
    createdAt: x.createdAt, lastUpdateAt: x.lastUpdateAt, closedAt: x.closedAt,
    unread: !!x.lastUpdateAt && (!x.customerSeenAt || new Date(x.customerSeenAt) < new Date(x.lastUpdateAt)),
    canCancel: ['new', 'in-review', 'quote-sent'].includes(status),
  };
}

export async function cancelByCustomer(e, user) {
  const status = normalizeStatus(e.status);
  if (!['new', 'in-review', 'quote-sent'].includes(status)) throw bad('This enquiry can no longer be cancelled online. Please contact us.');
  e.status = 'cancelled'; e.closedAt = new Date();
  e.updates.push({ status: 'cancelled', title: 'Status: Cancelled', message: 'You cancelled this enquiry.', by: user.name });
  e.lastUpdateAt = new Date(); e.customerSeenAt = new Date();
  await e.save();
  fire(notifyAdmin('newEnquiry', { title: `Enquiry ${e.reference} cancelled by customer`, details: `${e.name} · ${e.email}` }));
  return e;
}
export { Enquiry };
