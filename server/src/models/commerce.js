import mongoose from 'mongoose';
const { Schema, model } = mongoose;

export const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'completed', 'cancelled', 'refunded'];
export const PAYMENT_STATUSES = ['pending', 'created', 'paid', 'failed', 'cancelled', 'refunded', 'demo'];

const orderSchema = new Schema({
  orderNumber: { type: String, unique: true, index: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  customer: { name: String, email: String, phone: String },
  items: [{
    product: { type: Schema.Types.ObjectId, ref: 'Product' },
    name: String, image: String, quantity: Number, unitPrice: Number, denomination: Number,
    recipientEmail: String, recipientName: String,
  }],
  subtotal: Number, discount: { type: Number, default: 0 },
  tax: { type: Number, default: 0 }, shipping: { type: Number, default: 0 },
  total: Number, currency: { type: String, default: 'INR' },
  couponCode: String, couponCounted: { type: Boolean, default: false },
  paymentMethod: { type: String, default: 'razorpay' },
  paymentStatus: { type: String, default: 'pending', index: true },
  paymentMode: String, // test | live
  payment: {
    razorpayOrderId: String, razorpayPaymentId: String, razorpaySignature: String,
    method: String, bank: String, vpa: String, cardLast4: String, cardNetwork: String,
    amount: Number, failureReason: String, paidAt: Date, attempts: { type: Number, default: 0 },
  },
  orderStatus: { type: String, default: 'pending', index: true },
  deliveryStatus: { type: String, default: 'pending' },
  giftMessage: String, notes: String,
  internalNotes: [{ text: String, by: String, at: { type: Date, default: Date.now } }],
  history: [{ status: String, note: String, by: String, at: { type: Date, default: Date.now } }],
}, { timestamps: true });
orderSchema.index({ 'payment.razorpayOrderId': 1 }, { sparse: true });
orderSchema.index({ 'payment.razorpayPaymentId': 1 }, { unique: true, partialFilterExpression: { 'payment.razorpayPaymentId': { $type: 'string' } } });
orderSchema.index({ createdAt: -1 });
export const Order = model('Order', orderSchema);

export const ENQUIRY_STATUSES = ['new', 'contacted', 'in-discussion', 'converted', 'closed'];
export const Enquiry = model('Enquiry', new Schema({
  reference: { type: String, unique: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  phone: String, company: String, message: String,
  quantity: String, budget: String,
  source: { type: String, default: 'checkout', index: true }, // checkout | contact | corporate | product
  items: [{ product: { type: Schema.Types.ObjectId, ref: 'Product' }, name: String, denomination: Number, quantity: Number, unitPrice: Number }],
  estimatedTotal: Number,
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, default: 'new', index: true },
  notes: [{ text: String, by: String, at: { type: Date, default: Date.now } }],
  contactLog: [{ channel: String, subject: String, message: String, by: String, ok: Boolean, error: String, at: { type: Date, default: Date.now } }],
}, { timestamps: true }));

export const Subscriber = model('Subscriber', new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  active: { type: Boolean, default: true },
}, { timestamps: true }));
