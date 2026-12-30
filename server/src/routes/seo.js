import { Router } from 'express';
import { asyncHandler } from '../utils/async.js';
import { renderPage, sitemapXml, robotsTxt } from '../services/seo.js';

// Served through nginx: /sitemap.xml and /robots.txt, plus crawler-ready HTML for search and social bots.
const r = Router();
r.get('/seo/sitemap.xml', asyncHandler(async (req, res) => res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(await sitemapXml())));
r.get('/seo/robots.txt', asyncHandler(async (req, res) => res.type('text/plain').set('Cache-Control', 'public, max-age=3600').send(await robotsTxt())));
r.get('/seo/page', asyncHandler(async (req, res) => {
  const raw = String(req.get('x-seo-path') || req.query.path || '/').split('?')[0];
  const pathname = raw.startsWith('/') && raw.length < 300 ? raw : '/';
  const { status, html } = await renderPage(pathname);
  res.status(status).type('html').set('Cache-Control', 'public, max-age=600').send(html);
}));
export default r;
