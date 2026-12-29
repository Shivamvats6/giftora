import { Router } from 'express';
import mongoose from 'mongoose';
import { Product, Category, Brand, Banner, Coupon, HomeSection } from '../../models/index.js';
import { requirePerm } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/async.js';
import { HttpError, bad, notFound } from '../../utils/http.js';
import { escapeRegex, paginate, pick, slugify, uniqueSuffix } from '../../utils/helpers.js';
import { audit } from '../../services/audit.js';

/** Generic admin CRUD: whitelisted fields (no mass assignment), pagination, search, filters, audit trail. */
function crud(router, { path, Model, perm, fields, search = ['name'], filters = [], sort = '-createdAt', before, after, label = path, slug = false, unique }) {
  const guard = requirePerm(perm);
  const body = async (req, existing) => {
    let data = pick(req.body, fields);
    if (before) data = (await before(data, existing, req)) || data;
    return data;
  };

  router.get(`/${path}`, guard, asyncHandler(async (req, res) => {
    const q = {};
    if (req.query.search) { const re = new RegExp(escapeRegex(String(req.query.search).slice(0, 80)), 'i'); q.$or = search.map(f => ({ [f]: re })); }
    for (const f of filters) if (req.query[f] !== undefined && req.query[f] !== '') q[f] = ['active', 'featured', 'popular', 'trending'].includes(f) ? req.query[f] === 'true' : String(req.query[f]);
    res.json(await paginate(Model, q, { page: req.query.page, limit: req.query.limit || 20, sort: req.query.sort || sort }));
  }));
  router.get(`/${path}/:id`, guard, asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound();
    const doc = await Model.findById(req.params.id).lean();
    if (!doc) throw notFound(`${label} not found`);
    res.json(doc);
  }));
  router.post(`/${path}`, guard, asyncHandler(async (req, res) => {
    const data = await body(req);
    if (slug && data.name && !data.slug) data.slug = slugify(data.name) + '-' + uniqueSuffix();
    if (data.code) data.code = String(data.code).toUpperCase().replace(/\s+/g, '');
    const doc = await Model.create(data);
    if (after) await after(doc, req);
    await audit(req, `${path}.create`, label, doc._id, `Created ${label}: ${doc.name || doc.code || doc.title || doc.key || doc._id}`);
    res.status(201).json(doc);
  }));
  router.put(`/${path}/:id`, guard, asyncHandler(async (req, res) => {
    const doc = await Model.findById(req.params.id);
    if (!doc) throw notFound(`${label} not found`);
    const data = await body(req, doc);
    if (data.code) data.code = String(data.code).toUpperCase().replace(/\s+/g, '');
    doc.set(data); await doc.save();
    if (after) await after(doc, req);
    await audit(req, `${path}.update`, label, doc._id, `Updated ${label}: ${doc.name || doc.code || doc.title || doc.key || doc._id}`);
    res.json(doc);
  }));
  router.delete(`/${path}/:id`, guard, asyncHandler(async (req, res) => {
    const doc = await Model.findByIdAndDelete(req.params.id);
    if (!doc) throw notFound(`${label} not found`);
    await audit(req, `${path}.delete`, label, doc._id, `Deleted ${label}: ${doc.name || doc.code || doc.title || doc.key || doc._id}`);
    res.json({ message: 'Deleted' });
  }));
}

const numList = v => (Array.isArray(v) ? v : String(v || '').split(',')).map(x => Number(String(x).trim())).filter(n => Number.isFinite(n) && n > 0);
const strList = v => (Array.isArray(v) ? v : String(v || '').split(',')).map(x => String(x).trim()).filter(Boolean);

export default function mount(router) {
  crud(router, {
    path: 'products', Model: Product, perm: 'products.manage', label: 'Product', slug: true, search: ['name', 'brandName', 'categoryName', 'tags'], filters: ['type', 'active', 'featured', 'categoryName', 'brandName'],
    fields: ['name', 'slug', 'brand', 'brandName', 'category', 'categoryName', 'description', 'shortDescription', 'howToRedeem', 'image', 'images', 'type', 'denominations', 'variants', 'price', 'discount', 'stock', 'featured', 'popular', 'trending', 'offer', 'active', 'validity', 'terms', 'delivery', 'tags', 'seoTitle', 'seoDescription'],
    async before(d, existing) {
      if ('denominations' in d) d.denominations = numList(d.denominations);
      if ('tags' in d) d.tags = strList(d.tags);
      if ('images' in d) d.images = strList(d.images).slice(0, 12);
      if ('variants' in d) {
        d.variants = (Array.isArray(d.variants) ? d.variants : []).slice(0, 40).map(v => ({ ...(v._id && mongoose.isValidObjectId(v._id) ? { _id: v._id } : {}), label: String(v.label || '').slice(0, 60), value: Number(v.value), sku: String(v.sku || '').slice(0, 60), stock: v.stock === '' || v.stock === undefined ? -1 : Number(v.stock), active: v.active !== false }));
        if (d.variants.some(v => !(v.value > 0))) throw bad('Every variant needs a value greater than 0');
      }
      if (d.discount !== undefined) d.discount = Math.max(0, Math.min(90, Number(d.discount) || 0));
      // Keep human-readable brand/category names in sync with linked documents.
      if (d.brand) { const b = await Brand.findById(d.brand).select('name'); if (b) d.brandName = b.name; } else if (d.brandName) { const b = await Brand.findOne({ name: new RegExp(`^${escapeRegex(d.brandName)}$`, 'i') }).select('_id name'); if (b) { d.brand = b._id; d.brandName = b.name; } }
      if (d.category) { const c = await Category.findById(d.category).select('name'); if (c) d.categoryName = c.name; } else if (d.categoryName) { const c = await Category.findOne({ name: new RegExp(`^${escapeRegex(d.categoryName)}$`, 'i') }).select('_id name'); if (c) { d.category = c._id; d.categoryName = c.name; } }
      const prices = [...(d.variants?.filter(v => v.active).map(v => v.value) || []), ...(d.denominations || [])];
      if (prices.length && !(d.price > 0)) d.price = Math.min(...prices);
      if (!existing && !d.name) throw bad('Product name is required');
      if (d.image === '' && d.images?.length) d.image = d.images[0];
    },
  });
  crud(router, { path: 'categories', Model: Category, perm: 'catalog.manage', label: 'Category', slug: true, filters: ['active'], sort: 'sort name', fields: ['name', 'description', 'icon', 'image', 'active', 'sort', 'seoTitle', 'seoDescription'] });
  crud(router, { path: 'brands', Model: Brand, perm: 'catalog.manage', label: 'Brand', slug: true, filters: ['active', 'featured'], sort: 'sort name', fields: ['name', 'logo', 'description', 'website', 'featured', 'active', 'sort'] });
  crud(router, { path: 'banners', Model: Banner, perm: 'content.manage', label: 'Banner', search: ['title', 'subtitle'], filters: ['placement', 'active'], sort: 'placement sort', fields: ['title', 'subtitle', 'eyebrow', 'image', 'mobileImage', 'ctaText', 'ctaLink', 'placement', 'theme', 'active', 'sort'] });
  crud(router, { path: 'home-sections', Model: HomeSection, perm: 'content.manage', label: 'Homepage section', search: ['title', 'key'], sort: 'sort', fields: ['eyebrow', 'title', 'subtitle', 'ctaText', 'ctaLink', 'items', 'limit', 'visible', 'sort'],
    before(d) { if (d.items) d.items = (Array.isArray(d.items) ? d.items : []).slice(0, 12); } });
  crud(router, { path: 'coupons', Model: Coupon, perm: 'coupons.manage', label: 'Coupon', search: ['code', 'description'], filters: ['active', 'type'], fields: ['code', 'description', 'type', 'value', 'minOrder', 'maxDiscount', 'usageLimit', 'startsAt', 'expiresAt', 'active'],
    before(d) { if (d.type === 'percentage' && d.value > 100) throw bad('Percentage cannot exceed 100'); if (d.value !== undefined && !(Number(d.value) >= 0)) throw bad('Enter a valid value'); } });
}
