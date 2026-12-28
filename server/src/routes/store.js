import { Router } from 'express';
import { Product, Category, Brand, Banner, HomeSection, Subscriber, Enquiry } from '../models/index.js';
import { optionalAuth } from '../middleware/auth.js';
import { check } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async.js';
import { HttpError, bad, notFound } from '../utils/http.js';
import { escapeRegex, paginate } from '../utils/helpers.js';
import { getPublicSettings, getGroup } from '../services/settings.js';
import { evaluateCoupon, priceCart } from '../services/orders.js';
import { notifyCustomer, notifyAdmin, fire } from '../services/notify.js';
import { writeLimiter } from './limiters.js';
import mongoose from 'mongoose';

const r = Router();
const card = '-terms -seoTitle -seoDescription -howToRedeem';
const activeProducts = { active: true };

r.get('/health', (req, res) => res.json({ status: 'ok', service: 'GIFtora API', time: new Date().toISOString() }));
r.get('/settings/public', asyncHandler(async (req, res) => res.json(await getPublicSettings())));

r.get('/storefront', asyncHandler(async (req, res) => {
  const L = (f, sort, n = 12) => Product.find({ ...activeProducts, ...f }).select(card).sort(sort).limit(n).lean();
  const [settings, banners, categories, brands, sections, products, featured, trending, bestsellers, offers] = await Promise.all([
    getPublicSettings(),
    Banner.find({ active: true }).sort('sort -createdAt').lean(),
    Category.find({ active: true }).sort('sort name').lean(),
    Brand.find({ active: true }).sort('-featured sort name').lean(),
    HomeSection.find().sort('sort').lean(),
    L({}, '-featured -popular -createdAt', 24),
    L({ featured: true }, '-updatedAt'), L({ trending: true }, '-updatedAt'),
    L({}, '-sold -popular -createdAt', 8), L({ $or: [{ offer: true }, { discount: { $gt: 0 } }] }, '-discount', 8),
  ]);
  res.json({ settings, banners, categories, brands, sections, products, featured, trending, bestsellers, offers });
}));

r.get('/products', asyncHandler(async (req, res) => {
  const q = { ...activeProducts };
  const { search, category, brand, type, minPrice, maxPrice, sort = 'featured' } = req.query;
  if (category) {
    const re = new RegExp(`^${escapeRegex(category)}$`, 'i');
    const c = await Category.findOne({ $or: [{ slug: String(category) }, { name: re }] }).select('_id');
    q.$and = [...(q.$and || []), { $or: [{ categoryName: re }, ...(c ? [{ category: c._id }] : [])] }];
  }
  if (brand) { const re = new RegExp(`^${escapeRegex(brand)}$`, 'i'); const b = await Brand.findOne({ $or: [{ slug: brand }, { name: re }] }).select('_id'); q.$and = [...(q.$and || []), { $or: [{ brandName: re }, ...(b ? [{ brand: b._id }] : [])] }]; }
  if (type) q.type = String(type);
  if (req.query.featured === 'true') q.featured = true;
  if (req.query.trending === 'true') q.trending = true;
  if (req.query.offer === 'true') q.discount = { $gt: 0 };
  if (search) { const re = new RegExp(escapeRegex(String(search).slice(0, 80)), 'i'); q.$and = [...(q.$and || []), { $or: [{ name: re }, { brandName: re }, { categoryName: re }, { tags: re }] }]; }
  if (minPrice || maxPrice) { const pr = {}; if (minPrice) pr.$gte = Number(minPrice); if (maxPrice) pr.$lte = Number(maxPrice); q.price = pr; }
  const sorts = { featured: '-featured -popular -createdAt', newest: '-createdAt', 'price-asc': 'price', 'price-desc': '-price', popular: '-sold -popular', discount: '-discount' };
  res.json(await paginate(Product, q, { page: req.query.page, limit: req.query.limit || 24, sort: sorts[sort] || sorts.featured, select: card }));
}));

r.get('/products/:id', asyncHandler(async (req, res) => {
  const id = req.params.id;
  const p = await Product.findOne({ ...(mongoose.isValidObjectId(id) ? { _id: id } : { slug: id }), ...activeProducts }).lean();
  if (!p) throw notFound('Product not found');
  const related = await Product.find({ ...activeProducts, _id: { $ne: p._id }, $or: [{ categoryName: p.categoryName }, { brandName: p.brandName }] }).select(card).limit(6).lean();
  res.json({ ...p, related });
}));

r.get('/categories', asyncHandler(async (req, res) => {
  const cats = await Category.find({ active: true }).sort('sort name').lean();
  const counts = await Product.aggregate([{ $match: activeProducts }, { $group: { _id: '$categoryName', n: { $sum: 1 } } }]).catch(() => []);
  const m = Object.fromEntries(counts.map(c => [c._id, c.n]));
  res.json(cats.map(c => ({ ...c, productCount: m[c.name] || 0 })));
}));
r.get('/brands', asyncHandler(async (req, res) => res.json(await Brand.find({ active: true }).sort('-featured sort name').lean())));
r.get('/brands/:slug', asyncHandler(async (req, res) => {
  const b = await Brand.findOne({ slug: req.params.slug, active: true }).lean();
  if (!b) throw notFound('Brand not found');
  res.json({ ...b, products: await Product.find({ ...activeProducts, $or: [{ brand: b._id }, { brandName: b.name }] }).select(card).lean() });
}));

r.post('/coupons/validate', asyncHandler(async (req, res) => {
  const { couponsEnabled } = await getGroup('checkout');
  if (!couponsEnabled) throw bad('Coupons are not available right now');
  const { coupon, discount } = await evaluateCoupon(req.body.code, Number(req.body.subtotal || 0));
  res.json({ code: coupon.code, discount, description: coupon.description, message: 'Coupon applied' });
}));

r.post('/newsletter', writeLimiter, asyncHandler(async (req, res) => {
  const { email } = check(req.body, { email: { type: 'email', required: true, label: 'Email' } });
  await Subscriber.updateOne({ email }, { $setOnInsert: { email }, $set: { active: true } }, { upsert: true });
  res.status(201).json({ message: 'You are subscribed. Thank you!' });
}));

// Public enquiry / quote request. Used by the checkout fallback, contact page and corporate gifting.
r.post('/enquiries', writeLimiter, optionalAuth, asyncHandler(async (req, res) => {
  if (req.body.website) return res.status(201).json({ message: 'Thank you! We will be in touch shortly.' }); // honeypot
  const b = check(req.body, {
    name: { required: true, label: 'Name', max: 100 }, email: { type: 'email', required: true, label: 'Email' }, phone: { label: 'Phone', max: 20 },
    company: { max: 120 }, message: { max: 3000 }, quantity: { max: 60 }, budget: { max: 60 }, source: { enum: ['checkout', 'contact', 'corporate', 'product'], default: 'contact' },
  });
  if (!b.message && !(req.body.items || []).length) throw bad('Tell us what you need');
  let items = [], estimatedTotal;
  if (Array.isArray(req.body.items) && req.body.items.length) {
    try {
      const priced = await priceCart(req.body.items.slice(0, 30).map(i => ({ productId: i.productId, denomination: i.denomination, quantity: i.quantity })), null);
      items = priced.lines.map(l => ({ product: l.product, name: l.name, denomination: l.denomination, quantity: l.quantity, unitPrice: l.unitPrice })); estimatedTotal = priced.total;
    } catch (e) { throw e instanceof HttpError ? e : bad('Some items could not be added to your enquiry'); }
  }
  const reference = 'ENQ-' + Date.now().toString(36).toUpperCase().slice(-6) + Math.random().toString(36).slice(2, 4).toUpperCase();
  const enquiry = await Enquiry.create({ ...b, reference, items, estimatedTotal, user: req.user?._id, updates: [{ status: 'new', title: 'Enquiry received', message: 'We have received your enquiry. Our team will review it and get back to you shortly.', by: 'system' }] });
  fire(notifyCustomer('enquiryReceived', { email: enquiry.email, phone: enquiry.phone, vars: { name: enquiry.name, reference } }));
  fire(notifyAdmin('newEnquiry', { title: `New enquiry ${reference}`, details: `${enquiry.name} · ${enquiry.email} · ${enquiry.phone || ''}\n${enquiry.company ? enquiry.company + '\n' : ''}${enquiry.message || ''}` }));
  res.status(201).json({ message: 'Thank you! We will be in touch shortly.', reference, id: enquiry._id, tracked: !!req.user });
}));

export default r;
