import { Router } from 'express';
import { protect, requireStaff, userPermissions } from '../../middleware/auth.js';
import { upload, saveUpload } from '../../middleware/upload.js';
import { asyncHandler } from '../../utils/async.js';
import { escapeRegex } from '../../utils/helpers.js';
import { requirePerm } from '../../middleware/auth.js';
import { Order, Enquiry, Product, User } from '../../models/index.js';
import { audit } from '../../services/audit.js';
import mountCrud from './crud.js';
import orders from './orders.js';
import customers from './customers.js';
import enquiries from './enquiries.js';
import settings from './settings.js';
import roles from './roles.js';
import reports from './reports.js';

const r = Router();
r.use(protect, requireStaff); // role comes from the database, never from the client

mountCrud(r);
r.use(orders, customers, enquiries, settings, roles, reports);

r.post('/upload', asyncHandler(async (req, res, next) => {
  const perms = await userPermissions(req.user);
  if (!(perms.includes('*') || ['products.manage', 'catalog.manage', 'content.manage', 'settings.general'].some(p => perms.includes(p)))) return res.status(403).json({ message: 'You do not have permission to upload files' });
  next();
}), upload.single('file'), asyncHandler(async (req, res) => {
  const out = await saveUpload(req.file);
  await audit(req, 'upload', 'File', out.filename, `Uploaded ${out.filename}`);
  res.status(201).json(out);
}));

// Global admin search across the modules the staff member can open.
r.get('/search', asyncHandler(async (req, res) => {
  const term = String(req.query.q || '').trim().slice(0, 60);
  if (term.length < 2) return res.json({ orders: [], products: [], customers: [], enquiries: [] });
  const re = new RegExp(escapeRegex(term), 'i');
  const perms = await userPermissions(req.user);
  const can = p => perms.includes('*') || perms.includes(p);
  const [o, p, c, e] = await Promise.all([
    can('orders.view') ? Order.find({ $or: [{ orderNumber: re }, { 'customer.name': re }, { 'customer.email': re }] }).sort('-createdAt').limit(5).select('orderNumber customer total orderStatus').lean() : [],
    can('products.manage') ? Product.find({ $or: [{ name: re }, { brandName: re }] }).limit(5).select('name brandName image').lean() : [],
    can('customers.view') ? User.find({ role: 'customer', $or: [{ name: re }, { email: re }, { phone: re }] }).limit(5).select('name email').lean() : [],
    can('enquiries.manage') ? Enquiry.find({ $or: [{ name: re }, { email: re }, { reference: re }] }).limit(5).select('name reference status').lean() : [],
  ]);
  res.json({ orders: o, products: p, customers: c, enquiries: e });
}));

// Notification bell: new orders / enquiries since the staff member last looked.
r.get('/notifications', asyncHandler(async (req, res) => {
  const perms = await userPermissions(req.user);
  const can = p => perms.includes('*') || perms.includes(p);
  const since = req.user.notificationsSeenAt || new Date(0);
  const [orders, enquiries, failed] = await Promise.all([
    can('orders.view') ? Order.find({ paymentStatus: 'paid' }).sort('-updatedAt').limit(8).select('orderNumber total customer payment.paidAt updatedAt').lean() : [],
    can('enquiries.manage') ? Enquiry.find().sort('-createdAt').limit(8).select('reference name source status createdAt').lean() : [],
    can('orders.view') ? Order.find({ paymentStatus: 'failed' }).sort('-updatedAt').limit(5).select('orderNumber total customer updatedAt payment.failureReason').lean() : [],
  ]);
  const items = [
    ...orders.map(o => ({ type: 'order', id: String(o._id), title: `Order ${o.orderNumber} paid`, text: `${o.customer?.name || ''} · ₹${o.total}`, at: o.payment?.paidAt || o.updatedAt, link: `/admin/orders/${o._id}` })),
    ...enquiries.map(e => ({ type: 'enquiry', id: String(e._id), title: `New enquiry ${e.reference}`, text: `${e.name} · ${e.source}`, at: e.createdAt, link: '/admin/enquiries' })),
    ...failed.map(o => ({ type: 'failed', id: String(o._id), title: `Payment failed ${o.orderNumber}`, text: o.payment?.failureReason || `₹${o.total}`, at: o.updatedAt, link: `/admin/orders/${o._id}` })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 12).map(n => ({ ...n, unread: new Date(n.at) > since }));
  res.json({ items, unread: items.filter(n => n.unread).length });
}));
r.post('/notifications/seen', asyncHandler(async (req, res) => { req.user.notificationsSeenAt = new Date(); await req.user.save(); res.json({ ok: true }); }));

export default r;
