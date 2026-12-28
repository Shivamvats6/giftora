import { Router } from 'express';
import { Enquiry } from '../models/index.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/async.js';
import { notFound } from '../utils/http.js';
import { cancelByCustomer, customerView } from '../services/enquiries.js';

// Customer side of enquiries: list, read updates, cancel. Needs a signed-in customer and only ever returns their own.
export const enquiriesRouter = Router();
const r = enquiriesRouter;
const own = async (req, id) => { const e = await Enquiry.findOne({ _id: id, user: req.user._id }); if (!e) throw notFound('Enquiry not found'); return e; };

r.get('/my', protect, asyncHandler(async (req, res) => res.json((await Enquiry.find({ user: req.user._id }).sort('-createdAt').limit(200)).map(customerView))));
r.get('/my/unread', protect, asyncHandler(async (req, res) => {
  const rows = await Enquiry.find({ user: req.user._id, lastUpdateAt: { $exists: true, $ne: null } }).select('lastUpdateAt customerSeenAt').lean();
  res.json({ count: rows.filter(e => !e.customerSeenAt || new Date(e.customerSeenAt) < new Date(e.lastUpdateAt)).length });
}));
r.get('/:id', protect, asyncHandler(async (req, res) => {
  const e = await own(req, req.params.id);
  const view = customerView(e);
  if (view.unread) { e.customerSeenAt = new Date(); await e.save(); }
  res.json(view);
}));
r.post('/:id/cancel', protect, asyncHandler(async (req, res) => res.json(customerView(await cancelByCustomer(await own(req, req.params.id), req.user)))));
