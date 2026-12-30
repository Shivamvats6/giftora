import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Product, Category, Brand } from '../models/index.js';
import { getPublicSettings } from './settings.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const DIST = process.env.CLIENT_DIST || path.resolve(here, '../../../client/dist');

export const siteBase = () => (env.clientUrls.find(u => u.startsWith('https://')) || env.clientUrls[0]).replace(/\/$/, '');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };
const abs = p => !p ? '' : /^https?:\/\//.test(p) ? p : `${siteBase()}${p.startsWith('/') ? '' : '/'}${p}`;

// Pages that must never appear in search results (private, transactional or utility screens).
const PRIVATE = /^\/(cart|checkout|account|orders|enquiries|wishlist|login|register|forgot-password|reset-password|order-success|admin)(\/|$)/;
const STATIC = {
  '/shop': ['Shop gift cards, prepaid cards and vouchers', 'Browse every digital gift card, prepaid card, travel voucher and employee benefit in one place. Instant delivery on eligible orders.'],
  '/gift-cards': ['Digital gift cards', 'Buy digital gift cards from popular shopping, food, entertainment and lifestyle brands. Delivered instantly by email.'],
  '/prepaid-cards': ['Prepaid cards', 'Prepaid cards for gifting and rewards. Choose a value, add a message and send it in minutes.'],
  '/travel': ['Travel & experience vouchers', 'Gift travel vouchers, stays and experiences. Pick an amount and send it digitally.'],
  '/benefits': ['Employee benefit cards', 'Reward and recognise your team with benefit cards and vouchers, in single or bulk orders.'],
  '/categories': ['Gift categories', 'Explore gift cards and vouchers by category: shopping, food, travel, entertainment and more.'],
  '/brands': ['Brands', 'All the brands available as gift cards and vouchers.'],
  '/corporate': ['Corporate gifting and bulk orders', 'Bulk gift cards for employees, clients and events. Custom branding, volume pricing and dedicated support. Request a quote.'],
  '/contact': ['Contact us', 'Questions about an order, bulk gifting or partnerships? Reach the team by email, phone or WhatsApp.'],
  '/about': ['About us', 'Learn who we are and how we make digital gifting simple, secure and delightful.'],
  '/faqs': ['Frequently asked questions', 'Answers about ordering, delivery, redemption, payments and refunds for digital gift cards.'],
  '/privacy': ['Privacy policy', 'How we collect, use and protect your personal information.'],
  '/terms': ['Terms & conditions', 'The terms that apply when you use the site and buy digital gift cards and vouchers.'],
  '/refund-policy': ['Refund policy', 'When digital gift cards and vouchers can be refunded or cancelled.'],
  '/search': ['Search', 'Search gift cards, brands and experiences.'],
};
const PRODUCT_TYPE = { 'gift-card': 'Gift card', 'prepaid-card': 'Prepaid card', 'travel-card': 'Travel voucher', coupon: 'Coupon', benefit: 'Benefit card' };

const lowest = p => {
  const vals = (p.variants?.filter(v => v.active !== false).map(v => v.value) || []).concat(p.denominations || []).filter(Boolean);
  const base = vals.length ? Math.min(...vals) : p.price || 0;
  return Math.round(base * (1 - (p.discount || 0) / 100) * 100) / 100;
};

/** Everything a crawler needs for one URL path. Returns null when the page does not exist. */
export async function metaFor(pathname) {
  const s = await getPublicSettings();
  const site = s.siteName || 'GIFtora';
  const seo = s.seo || {};
  const base = siteBase();
  let p = pathname.replace(/\/+$/, '') || '/';
  const m = { site, url: `${base}${p === '/' ? '/' : p}`, image: abs(s.seo?.ogImage ? `/uploads/${String(s.seo.ogImage).replace(/^\/?uploads\//, '')}` : '') || '', type: 'website', robots: seo.robots || 'index,follow', ld: [], body: '' };
  if (seo.ogImage) m.image = /^https?:|^\//.test(seo.ogImage) ? abs(seo.ogImage) : abs(`/uploads/${seo.ogImage}`);
  const media = x => x ? (/^https?:\/\//.test(x) ? x : abs(x.startsWith('/') ? x : `/uploads/${x}`)) : '';
  const crumbs = items => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${base}${url}` })) });
  const org = { '@context': 'https://schema.org', '@type': 'Organization', name: site, url: base, logo: media(s.logo) || undefined, email: s.supportEmail || undefined, telephone: s.phone || undefined, sameAs: Object.values(s.social || {}).filter(Boolean) };

  if (PRIVATE.test(p)) return { ...m, title: `${site}`, description: '', robots: 'noindex,nofollow', private: true };

  if (p === '/') {
    m.title = seo.metaTitle || `${site} — ${s.tagline || 'Gift cards and vouchers'}`;
    m.description = clip(seo.metaDescription, 160);
    m.ld.push(org, { '@context': 'https://schema.org', '@type': 'WebSite', name: site, url: base, potentialAction: { '@type': 'SearchAction', target: `${base}/search?q={search_term_string}`, 'query-input': 'required name=search_term_string' } });
    return m;
  }
  if (STATIC[p]) {
    const [t, d] = STATIC[p];
    m.title = `${t} | ${site}`; m.description = d;
    m.ld.push(crumbs([['Home', '/'], [t, p]]));
    if (p === '/faqs' && s.pages?.faqs?.length) m.ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: s.pages.faqs.slice(0, 30).map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
    if (p === '/contact') m.ld.push({ ...org, '@type': 'Organization', contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: s.supportEmail || undefined, telephone: s.phone || undefined, areaServed: 'IN', availableLanguage: ['en', 'hi'] } });
    if (p === '/search') m.robots = 'noindex,follow';
    return m;
  }
  let mm;
  if ((mm = p.match(/^\/categories\/([^/]+)$/))) {
    const c = await Category.findOne({ slug: mm[1], active: true }).lean(); if (!c) return null;
    m.title = c.seoTitle || `${c.name} gift cards and vouchers | ${site}`; m.description = clip(c.seoDescription || c.description || `Shop ${c.name} gift cards and vouchers. Instant digital delivery.`, 160);
    m.image = media(c.image) || m.image; m.ld.push(crumbs([['Home', '/'], ['Categories', '/categories'], [c.name, p]]));
    const items = await Product.find({ active: true, $or: [{ category: c._id }, { categoryName: c.name }] }).select('name slug').limit(40).lean();
    m.links = items.map(i => [i.name, `/product/${i.slug || i._id}`]); m.h1 = c.name; return m;
  }
  if ((mm = p.match(/^\/brands\/([^/]+)$/))) {
    const b = await Brand.findOne({ slug: mm[1], active: true }).lean(); if (!b) return null;
    m.title = `${b.name} gift cards and vouchers | ${site}`; m.description = clip(b.description || `Buy ${b.name} gift cards and vouchers online with instant digital delivery.`, 160);
    m.image = media(b.logo) || m.image; m.ld.push(crumbs([['Home', '/'], ['Brands', '/brands'], [b.name, p]]), { '@context': 'https://schema.org', '@type': 'Brand', name: b.name, logo: media(b.logo) || undefined, url: b.website || undefined });
    const items = await Product.find({ active: true, $or: [{ brand: b._id }, { brandName: b.name }] }).select('name slug').limit(40).lean();
    m.links = items.map(i => [i.name, `/product/${i.slug || i._id}`]); m.h1 = b.name; return m;
  }
  if ((mm = p.match(/^\/product\/([^/]+)$/))) {
    const id = decodeURIComponent(mm[1]);
    const pr = await Product.findOne({ ...(mongoose.isValidObjectId(id) ? { _id: id } : { slug: id }), active: true }).lean(); if (!pr) return null;
    const price = lowest(pr); const kind = PRODUCT_TYPE[pr.type] || 'Gift card';
    m.canonicalPath = `/product/${pr.slug || pr._id}`; m.url = `${base}${m.canonicalPath}`;
    m.title = pr.seoTitle || `${pr.name}${pr.brandName && !pr.name.includes(pr.brandName) ? ` ${kind}` : ''} — buy online | ${site}`;
    m.description = clip(pr.seoDescription || pr.shortDescription || pr.description || `Buy ${pr.name} online${price ? ` from ₹${price}` : ''}. ${pr.delivery || 'Digital delivery'}.`, 160);
    m.image = media(pr.image || pr.images?.[0]) || m.image; m.type = 'product'; m.h1 = pr.name;
    const stock = pr.stock === 0 ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock';
    m.ld.push(crumbs([['Home', '/'], [kind + 's', '/shop'], [pr.name, m.canonicalPath]]), {
      '@context': 'https://schema.org', '@type': 'Product', name: pr.name, description: clip(pr.description || pr.shortDescription, 500) || undefined, image: [media(pr.image), ...(pr.images || []).map(media)].filter(Boolean).slice(0, 5),
      sku: String(pr.slug || pr._id), category: pr.categoryName || kind, brand: pr.brandName ? { '@type': 'Brand', name: pr.brandName } : undefined,
      offers: price ? { '@type': 'Offer', url: m.url, priceCurrency: 'INR', price: String(price), availability: stock, itemCondition: 'https://schema.org/NewCondition', seller: { '@type': 'Organization', name: site } } : undefined,
    });
    m.body = clip(pr.description || pr.shortDescription, 600); return m;
  }
  return null;
}

let htmlCache = { t: 0, v: '' };
const template = () => { const f = path.join(DIST, 'index.html'); const st = fs.statSync(f); if (htmlCache.t !== st.mtimeMs) htmlCache = { t: st.mtimeMs, v: fs.readFileSync(f, 'utf8') }; return htmlCache.v; };

/** index.html with the page's real title, description, canonical, social tags, JSON-LD and readable text. */
export async function renderPage(pathname) {
  let m = await metaFor(pathname); let html;
  try { html = template(); } catch { return { status: 503, html: 'Site build not found' }; }
  const info = m || { title: 'Page not found', description: '', robots: 'noindex,nofollow', url: siteBase() + pathname, ld: [], site: 'GIFtora', type: 'website', image: '' };
  const tags = [
    `<meta name="description" content="${esc(info.description)}" />`,
    `<meta name="robots" content="${esc(info.robots)}" />`,
    `<link rel="canonical" href="${esc(info.url)}" />`,
    `<meta property="og:site_name" content="${esc(info.site)}" />`, `<meta property="og:type" content="${info.type || 'website'}" />`,
    `<meta property="og:title" content="${esc(info.title)}" />`, `<meta property="og:description" content="${esc(info.description)}" />`, `<meta property="og:url" content="${esc(info.url)}" />`,
    info.image && `<meta property="og:image" content="${esc(info.image)}" />`,
    `<meta name="twitter:card" content="${info.image ? 'summary_large_image' : 'summary'}" />`, `<meta name="twitter:title" content="${esc(info.title)}" />`, `<meta name="twitter:description" content="${esc(info.description)}" />`,
    info.image && `<meta name="twitter:image" content="${esc(info.image)}" />`,
    ...info.ld.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`),
  ].filter(Boolean).join('\n    ');
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(info.title)}</title>`).replace(/<meta name="description"[^>]*>\s*/i, '').replace('</head>', `    ${tags}\n  </head>`);
  const links = (info.links || []).map(([n, u]) => `<li><a href="${esc(u)}">${esc(n)}</a></li>`).join('');
  const text = `<main><h1>${esc(info.h1 || info.title)}</h1>${info.description ? `<p>${esc(info.description)}</p>` : ''}${info.body ? `<p>${esc(info.body)}</p>` : ''}${links ? `<ul>${links}</ul>` : ''}<nav><a href="/shop">Shop</a> <a href="/categories">Categories</a> <a href="/brands">Brands</a> <a href="/corporate">Corporate gifting</a> <a href="/contact">Contact</a></nav></main>`;
  html = html.replace('<div id="root"></div>', `<div id="root">${text}</div>`);
  return { status: m ? 200 : 404, html };
}

export async function sitemapXml() {
  const base = siteBase();
  const [prods, cats, brands] = await Promise.all([
    Product.find({ active: true }).select('slug updatedAt').lean(), Category.find({ active: true }).select('slug updatedAt').lean(), Brand.find({ active: true }).select('slug updatedAt').lean(),
  ]);
  const u = (loc, pri, freq, d) => `  <url><loc>${esc(base + loc)}</loc>${d ? `<lastmod>${new Date(d).toISOString().slice(0, 10)}</lastmod>` : ''}<changefreq>${freq}</changefreq><priority>${pri}</priority></url>`;
  const rows = [u('/', '1.0', 'daily'), ...Object.keys(STATIC).filter(k => k !== '/search').map(k => u(k, ['/shop', '/corporate'].includes(k) ? '0.9' : '0.6', 'weekly')),
    ...cats.filter(c => c.slug).map(c => u(`/categories/${c.slug}`, '0.8', 'weekly', c.updatedAt)), ...brands.filter(b => b.slug).map(b => u(`/brands/${b.slug}`, '0.7', 'weekly', b.updatedAt)),
    ...prods.filter(x => x.slug).map(x => u(`/product/${x.slug}`, '0.8', 'weekly', x.updatedAt))];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`;
}

export async function robotsTxt() {
  const s = await getPublicSettings(); const open = !/noindex/i.test(s.seo?.robots || '');
  return open
    ? `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /cart\nDisallow: /checkout\nDisallow: /account\nDisallow: /orders\nDisallow: /enquiries\nDisallow: /wishlist\nDisallow: /login\nDisallow: /register\nDisallow: /forgot-password\nDisallow: /reset-password\nDisallow: /search\n\nSitemap: ${siteBase()}/sitemap.xml\n`
    : 'User-agent: *\nDisallow: /\n';
}
