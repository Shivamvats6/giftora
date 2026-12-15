import { Router } from 'express';
import { Enquiry, Subscriber, ENQUIRY_STATUSES, WhatsAppMessage } from '../../models/index.js';
import { requirePerm } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/async.js';
import { bad, notFound } from '../../utils/http.js';
import { escapeRegex, paginate } from '../../utils/helpers.js';
import { toCsv, sendCsv } from '../../utils/csv.js';
import { sendMail } from '../../services/email/index.js';
import { sendTextMessage } from '../../services/whatsapp.js';
import { audit } from '../../services/audit.js';

const r = Router();
const guard = requirePerm('enquiries.manage');
const filter = qs => {
  const q = {};
  if (qs.status) q.status = String(qs.status);
  if (qs.source) q.source = String(qs.source);
  if (qs.search) { const re = new RegExp(escapeRegex(String(qs.search).slice(0, 60)), 'i'); q.$or = [{ name: re }, { email: re }, { phone: re }, { reference: re }, { company: re }]; }
  return q;
};
r.get('/enquiries', guard, asyncHandler(async (req, res) => res.json(await paginate(Enquiry, filter(req.query), { page: req.query.page, limit: req.query.limit || 20 }))));
r.get('/enquiries/export', guard, asyncHandler(async (req, res) => {
  const rows = await Enquiry.find(filter(req.query)).sort('-createdAt').limit(10000).lean();
  sendCsv(res, 'enquiries', toCsv(rows, [{ label: 'Reference', value: 'reference' }, { label: 'Date', value: 'createdAt' }, { label: 'Name', value: 'name' }, { label: 'Email', value: 'email' }, { label: 'Phone', value: 'phone' }, { label: 'Company', value: 'company' }, { label: 'Source', value: 'source' }, { label: 'Status', value: 'status' }, { label: 'Message', value: 'message' }, { label: 'Estimated total', value: 'estimatedTotal' }]));
}));
r.get('/enquiries/:id', guard, asyncHandler(async (req, res) => { const e = await Enquiry.findById(req.params.id).lean(); if (!e) throw notFound('Enquiry not found'); res.json(e); }));
r.patch('/enquiries/:id', guard, asyncHandler(async (req, res) => {
  const e = await Enquiry.findById(req.params.id);
  if (!e) throw notFound('Enquiry not found');
  if (req.body.status) { if (!ENQUIRY_STATUSES.includes(req.body.status)) throw bad('Invalid status'); e.status = req.body.status; }
  if (req.body.noteText) e.notes.push({ text: String(req.body.noteText).slice(0, 1000), by: req.user.name });
  await e.save();
  await audit(req, 'enquiries.update', 'Enquiry', e._id, `Enquiry ${e.reference} → ${e.status}`);
  res.json(e);
}));
r.delete('/enquiries/:id', guard, asyncHandler(async (req, res) => {
  const e = await Enquiry.findByIdAndDelete(req.params.id);
  if (!e) throw notFound('Enquiry not found');
  await audit(req, 'enquiries.delete', 'Enquiry', e._id, `Deleted enquiry ${e.reference}`);
  res.json({ message: 'Deleted' });
}));
// Reply to the customer from the dashboard (real email / WhatsApp text via configured providers).
r.post('/enquiries/:id/reply', guard, asyncHandler(async (req, res) => {
  const e = await Enquiry.findById(req.params.id);
  if (!e) throw notFound('Enquiry not found');
  const { channel, subject, message } = req.body;
  if (!String(message || '').trim()) throw bad('Write a message first');
  let result;
  if (channel === 'whatsapp') { if (!e.phone) throw bad('This enquiry has no phone number'); result = await sendTextMessage(e.phone, message, 'enquiryReply'); }
  else result = await sendMail({ to: e.email, subject: subject || `Re: your enquiry ${e.reference}`, text: message, html: `<div style="font-family:Arial,sans-serif;line-height:1.6;white-space:pre-wrap">${String(message).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</div>` });
  e.contactLog.push({ channel: channel === 'whatsapp' ? 'whatsapp' : 'email', subject, message: String(message).slice(0, 2000), by: req.user.name, ok: !!result.ok, error: result.error });
  if (result.ok && e.status === 'new') e.status = 'contacted';
  await e.save();
  await audit(req, 'enquiries.reply', 'Enquiry', e._id, `Replied to ${e.reference} via ${channel || 'email'} (${result.ok ? 'sent' : 'failed'})`);
  if (!result.ok) return res.status(502).json({ message: result.error || 'Message could not be sent', enquiry: e });
  res.json({ message: 'Message sent', enquiry: e });
}));

r.get('/subscribers', guard, asyncHandler(async (req, res) => res.json(await paginate(Subscriber, req.query.search ? { email: new RegExp(escapeRegex(String(req.query.search)), 'i') } : {}, { page: req.query.page, limit: req.query.limit || 30 }))));
r.delete('/subscribers/:id', guard, asyncHandler(async (req, res) => { await Subscriber.findByIdAndDelete(req.params.id); res.json({ message: 'Removed' }); }));
export default r;
