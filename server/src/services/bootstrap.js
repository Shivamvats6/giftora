import bcrypt from 'bcryptjs';
import { Role, User, HomeSection } from '../models/index.js';
import { DEFAULT_ROLES } from '../config/permissions.js';
import { env } from '../config/env.js';

export const DEFAULT_SECTIONS = [
  { key: 'categories', type: 'categories', eyebrow: 'Browse', title: 'A gift for every moment', subtitle: 'Choose a collection to start.', ctaText: 'All categories', ctaLink: '/categories', sort: 1 },
  { key: 'featured', type: 'featured', eyebrow: 'Featured', title: 'Featured gift cards', subtitle: 'Hand-picked favourites, ready to send.', ctaText: 'View all', ctaLink: '/gift-cards', limit: 8, sort: 2 },
  { key: 'brands', type: 'brands', eyebrow: 'Brands', title: 'Popular brands', subtitle: 'Trusted names across shopping, travel and rewards.', ctaText: 'All brands', ctaLink: '/brands', sort: 3 },
  { key: 'trending', type: 'trending', eyebrow: 'Trending', title: 'Trending now', subtitle: 'What everyone is gifting this week.', ctaText: 'Explore', ctaLink: '/shop', limit: 8, sort: 4 },
  { key: 'offers', type: 'offers', eyebrow: 'Offers', title: 'Special offers', subtitle: 'Save more on selected cards.', ctaText: 'See offers', ctaLink: '/shop?offer=true', limit: 4, sort: 5 },
  { key: 'bestsellers', type: 'bestsellers', eyebrow: 'Best sellers', title: 'Best sellers', subtitle: 'The most-loved gifts on GIFtora.', ctaText: 'Shop best sellers', ctaLink: '/shop?sort=popular', limit: 4, sort: 6 },
  { key: 'corporate', type: 'corporate', eyebrow: 'For business', title: 'Corporate gifting, handled', subtitle: 'Reward teams and delight clients with bulk digital gifts, custom branding and dedicated support.', ctaText: 'Request a quote', ctaLink: '/corporate', sort: 7 },
  { key: 'why', type: 'why', eyebrow: 'Why GIFtora', title: 'Gifting you can trust', subtitle: '', sort: 8, items: [
    { icon: 'zap', title: 'Instant delivery', text: 'Digital gifts reach the recipient in seconds, by email.' },
    { icon: 'shield', title: 'Secure payments', text: 'Payments are verified server-side. Your details stay private.' },
    { icon: 'gift', title: 'Brands they love', text: 'A growing catalogue of gift cards, prepaid cards and experiences.' },
    { icon: 'headset', title: 'Real support', text: 'Talk to a person when you need help with an order.' }] },
  { key: 'testimonials', type: 'testimonials', eyebrow: 'Loved by customers', title: 'What people say', subtitle: '', sort: 9, items: [] },
  { key: 'newsletter', type: 'newsletter', eyebrow: 'Stay in the loop', title: 'Gift ideas, before everyone else.', subtitle: 'New brands, festive offers and corporate gifting tips.', sort: 10 },
];

/** Idempotent. Runs on every start: roles and homepage section skeletons exist, and an admin exists if credentials are provided. */
export async function ensureDefaults() {
  for (const r of DEFAULT_ROLES) await Role.updateOne({ key: r.key }, { $setOnInsert: r }, { upsert: true });
  for (const s of DEFAULT_SECTIONS) await HomeSection.updateOne({ key: s.key }, { $setOnInsert: s }, { upsert: true });
  // Legacy installs: accounts with role "admin" keep full access. Nothing to migrate.
  if (!(await User.exists({ role: 'admin' })) && env.adminPassword) {
    await User.create({ name: 'GIFtora Admin', email: env.adminEmail, password: await bcrypt.hash(env.adminPassword, 12), role: 'admin', emailVerified: true });
    console.log(`Created first admin account: ${env.adminEmail}`);
  }
}
