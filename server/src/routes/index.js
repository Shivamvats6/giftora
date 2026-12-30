import { Router } from 'express';
import store from './store.js';
import auth, { wishlistRouter } from './auth.js';
import { ordersRouter, paymentsRouter, razorpayWebhook } from './orders.js';
import { enquiriesRouter } from './enquiries.js';
import seo from './seo.js';
import admin from './admin/index.js';
import { asyncHandler } from '../utils/async.js';
import { verifyWebhookChallenge, webhookSignatureValid, handleWebhook } from '../services/whatsapp.js';

const r = Router();
r.use(seo);
r.use('/auth', auth);
r.use('/wishlist', wishlistRouter);
r.use('/orders', ordersRouter);
r.use('/enquiries', enquiriesRouter);
r.use('/payments', paymentsRouter);
r.post('/payments/webhook', asyncHandler(razorpayWebhook));

// WhatsApp Cloud API webhook: GET = verification handshake, POST = signed events.
r.get('/whatsapp/webhook', asyncHandler(async (req, res) => {
  const c = await verifyWebhookChallenge(req.query);
  return c ? res.status(200).send(c) : res.sendStatus(403);
}));
r.post('/whatsapp/webhook', asyncHandler(async (req, res) => {
  if (!(await webhookSignatureValid(req.rawBody, req.get('x-hub-signature-256')))) return res.sendStatus(403);
  res.sendStatus(200); // acknowledge fast, process after
  await handleWebhook(req.body).catch(e => console.error('[wa webhook]', e.message));
}));

r.use('/admin', admin);
r.use(store);
export default r;
