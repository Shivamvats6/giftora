import { assertEnv, env } from './config/env.js';
assertEnv();
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { User, Category, Brand, Product, Banner, Coupon } from './models/index.js';
import { ensureDefaults } from './services/bootstrap.js';
import { slugify } from './utils/helpers.js';

await connectDB();
await ensureDefaults();

let pwd = env.adminPassword;
if (!(await User.exists({ email: env.adminEmail }))) {
  const generated = !pwd;
  if (generated) pwd = crypto.randomBytes(9).toString('base64url') + '9a';
  await User.create({ name: 'GIFtora Admin', email: env.adminEmail, password: await bcrypt.hash(pwd, 12), role: 'admin', emailVerified: true });
  console.log(`Admin created: ${env.adminEmail}${generated ? `  password: ${pwd}  (generated, shown once — change it after login)` : ''}`);
}

if ((await Category.countDocuments()) === 0) {
  await Category.insertMany([
    ['Gift Cards', 'gift', 'Shop gift cards from your favourite brands'], ['Prepaid Cards', 'credit-card', 'Reloadable cards for rewards and expenses'], ['Travel & Experiences', 'plane', 'Trips, stays and experiences'],
    ['Expense Cards', 'briefcase', 'Corporate expense and meal cards'], ['Employee Benefits', 'users', 'Rewards and benefits for your team'], ['Coupons & Deals', 'ticket', 'Everyday savings'],
  ].map(([name, icon, description], i) => ({ name, slug: slugify(name), icon, description, sort: i })));
}
if ((await Brand.countDocuments()) === 0) await Brand.insertMany(['Amazon', 'Zaggle', 'Pine Perks', 'RuPay', 'NSDL Payments Bank', 'TimePay'].map((name, i) => ({ name, slug: slugify(name), description: 'Official brand collection', featured: i < 4, sort: i })));
if ((await Product.countDocuments()) === 0) {
  const samples = [
    ['Amazon Gift Card', 'Amazon', 'Gift Cards', 'gift-card', [100, 250, 500, 1000, 2000, 5000], 0, true, true],
    ['Zaggle Prepaid Card', 'Zaggle', 'Prepaid Cards', 'prepaid-card', [500, 1000, 2500, 5000, 10000], 0, true, false],
    ['Pine Perks Gift Card', 'Pine Perks', 'Gift Cards', 'gift-card', [500, 1000, 2500, 5000], 5, true, true],
    ['RuPay Prepaid Card', 'RuPay', 'Prepaid Cards', 'prepaid-card', [1000, 2000, 5000, 10000], 0, false, false],
    ['Travel Experience Voucher', 'TimePay', 'Travel & Experiences', 'travel-card', [1000, 2500, 5000, 10000], 10, true, true],
    ['Everyday Shopping Coupon', 'Pine Perks', 'Coupons & Deals', 'coupon', [100, 250, 500, 1000], 15, false, false],
    ['Team Rewards Card', 'Zaggle', 'Employee Benefits', 'benefit', [500, 1000, 5000], 0, false, true],
    ['Meal Benefit Card', 'NSDL Payments Bank', 'Expense Cards', 'benefit', [1000, 2000, 3000], 0, false, false],
  ];
  for (const [name, brandName, categoryName, type, denominations, discount, featured, trending] of samples) {
    const [brand, category] = await Promise.all([Brand.findOne({ name: brandName }), Category.findOne({ name: categoryName })]);
    await Product.create({ name, slug: slugify(name), brand: brand?._id, brandName, category: category?._id, categoryName, type, denominations, variants: denominations.map(v => ({ label: `₹${v}`, value: v })), price: denominations[0], discount, featured, popular: true, trending, offer: discount > 0,
      shortDescription: `A convenient digital ${type.replace('-', ' ')} delivered securely to any inbox.`, description: `Enjoy more with ${name}. A convenient digital reward, delivered securely by email within minutes of payment.`,
      howToRedeem: 'Open the email we send you, copy the code or tap the link, and redeem on the brand’s website or app.', validity: '12 months from issue', terms: 'Valid as per issuer terms and conditions.', stock: 500 });
  }
}
if ((await Banner.countDocuments()) === 0) await Banner.insertMany([
  { title: 'Gifting, made unforgettable.', subtitle: 'Digital gift cards, prepaid rewards and experiences from brands they love — delivered in seconds.', eyebrow: 'Premium digital gifting', ctaText: 'Explore gift cards', ctaLink: '/gift-cards', placement: 'home-hero', theme: 'violet', sort: 0 },
  { title: 'Corporate gifting at scale', subtitle: 'Bulk orders, custom branding and a dedicated account manager.', eyebrow: 'For teams', ctaText: 'Request a quote', ctaLink: '/corporate', placement: 'home-promo', theme: 'navy', sort: 1 },
  { title: 'Travel & experiences', subtitle: 'Give someone a trip worth remembering.', eyebrow: 'Experiences', ctaText: 'Browse experiences', ctaLink: '/travel', placement: 'home-promo', theme: 'orange', sort: 2 },
]);
if (!(await Coupon.exists({ code: 'WELCOME10' }))) await Coupon.create({ code: 'WELCOME10', description: '10% off your first order', type: 'percentage', value: 10, maxDiscount: 500, minOrder: 500 });
console.log('Seed complete.');
await mongoose.disconnect();
