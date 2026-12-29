import mongoose from 'mongoose';
const { Schema, model } = mongoose;

export const Category = model('Category', new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, index: true },
  description: String, icon: String, image: String,
  active: { type: Boolean, default: true },
  sort: { type: Number, default: 0 },
  seoTitle: String, seoDescription: String,
}, { timestamps: true }));

export const Brand = model('Brand', new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, index: true },
  logo: String, description: String, website: String,
  featured: { type: Boolean, default: false },
  active: { type: Boolean, default: true },
  sort: { type: Number, default: 0 },
}, { timestamps: true }));

const variantSchema = new Schema({
  label: String,
  value: { type: Number, required: true, min: 1 }, // face value / denomination in INR
  sku: String,
  stock: { type: Number, default: -1 }, // -1 = unlimited
  active: { type: Boolean, default: true },
});

const productSchema = new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, index: true },
  brand: { type: Schema.Types.ObjectId, ref: 'Brand' }, brandName: String,
  category: { type: Schema.Types.ObjectId, ref: 'Category' }, categoryName: String,
  description: String, shortDescription: String, howToRedeem: String,
  image: String, images: [String],
  type: { type: String, enum: ['gift-card', 'prepaid-card', 'travel-card', 'coupon', 'benefit'], default: 'gift-card', index: true },
  denominations: [Number],
  variants: [variantSchema],
  price: { type: Number, default: 0 },
  discount: { type: Number, default: 0, min: 0, max: 90 },
  stock: { type: Number, default: 100 },
  featured: { type: Boolean, default: false },
  popular: { type: Boolean, default: false },
  trending: { type: Boolean, default: false },
  offer: { type: Boolean, default: false },
  sold: { type: Number, default: 0 },
  active: { type: Boolean, default: true, index: true },
  validity: String, terms: String,
  delivery: { type: String, default: 'Digital delivery' },
  tags: [String],
  seoTitle: String, seoDescription: String,
}, { timestamps: true });
productSchema.index({ name: 'text', brandName: 'text', tags: 'text' });
export const Product = model('Product', productSchema);

export const Banner = model('Banner', new Schema({
  title: String, subtitle: String, eyebrow: String,
  image: String, mobileImage: String,
  ctaText: { type: String, default: 'Explore gifts' },
  ctaLink: { type: String, default: '/shop' },
  placement: { type: String, default: 'home-hero', index: true }, // home-hero | home-promo | home-offer | shop-top
  theme: { type: String, default: 'violet' }, // violet | navy | orange
  active: { type: Boolean, default: true },
  sort: { type: Number, default: 0 },
}, { timestamps: true }));

export const HomeSection = model('HomeSection', new Schema({
  key: { type: String, required: true, unique: true },
  type: { type: String, required: true },
  eyebrow: String, title: String, subtitle: String,
  ctaText: String, ctaLink: String,
  items: [Schema.Types.Mixed], // used by "why" and "testimonials"
  limit: { type: Number, default: 8 },
  visible: { type: Boolean, default: true },
  sort: { type: Number, default: 0 },
}, { timestamps: true }));

export const Coupon = model('Coupon', new Schema({
  code: { type: String, unique: true, uppercase: true, trim: true },
  description: String,
  type: { type: String, enum: ['percentage', 'flat'], default: 'percentage' },
  value: { type: Number, required: true, min: 0 },
  minOrder: { type: Number, default: 0 },
  maxDiscount: Number,
  usageLimit: Number,
  usedCount: { type: Number, default: 0 },
  startsAt: Date,
  expiresAt: Date,
  active: { type: Boolean, default: true },
}, { timestamps: true }));
