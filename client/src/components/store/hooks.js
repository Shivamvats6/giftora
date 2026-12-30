import { useCallback, useEffect, useState } from 'react';
import { errMsg, mediaUrl } from '../../lib/api';
import { useApp } from '../../context/AppContext';

/** Tiny data hook: fn must return a promise of data. Re-runs when deps change. */
export function useFetch(fn, deps) {
  const [state, set] = useState({ data: null, loading: true, error: '' });
  const run = useCallback(() => {
    let alive = true;
    set(s => ({ ...s, loading: true, error: '' }));
    fn().then(d => alive && set({ data: d, loading: false, error: '' })).catch(e => alive && set({ data: null, loading: false, error: errMsg(e) }));
    return () => { alive = false; };
  }, deps); // eslint-disable-line
  useEffect(() => run(), [run]);
  return { ...state, reload: run };
}

export function useCooldown() {
  const [left, setLeft] = useState(0);
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(l => l - 1), 1000); return () => clearTimeout(t); }, [left]);
  return [left, setLeft];
}

const PRIVATE_NOINDEX = { noindex: true };
const upsert = (sel, make) => { let el = document.head.querySelector(sel); const created = !el; if (!el) { el = make(); document.head.appendChild(el); } return [el, created]; };

/**
 * Page SEO: title, description, canonical, robots, Open Graph / Twitter tags and JSON-LD.
 * usePageTitle('Shop', { description, image, noindex, type, path, jsonLd }). Everything is restored on leave.
 */
export function usePageTitle(title, opts = {}) {
  const { settings: s } = useApp();
  const { description, image, noindex, type = 'website', path, jsonLd } = opts;
  const site = s.siteName || 'GIFtora';
  const ld = jsonLd ? JSON.stringify(jsonLd) : '';
  useEffect(() => {
    if (!title) return;
    const prevTitle = document.title;
    const full = title.includes(site) ? title : `${title} | ${site}`;
    document.title = full;
    const desc = (description || s.seo?.metaDescription || '').replace(/\s+/g, ' ').trim().slice(0, 160);
    const origin = window.location.origin; const url = origin + (path ?? window.location.pathname).replace(/\/+$/, '') || origin;
    const img = image ? (/^https?:/.test(image) ? image : origin + (image.startsWith('/') ? '' : '/') + image) : (s.seo?.ogImage ? mediaUrl(s.seo.ogImage) : '');
    const restore = [];
    const meta = (attr, key, content) => {
      if (!content) return;
      const [el, created] = upsert(`meta[${attr}="${key}"]`, () => { const m = document.createElement('meta'); m.setAttribute(attr, key); return m; });
      const prev = el.getAttribute('content'); el.setAttribute('content', content);
      restore.push(() => (created ? el.remove() : prev === null ? el.removeAttribute('content') : el.setAttribute('content', prev)));
    };
    meta('name', 'description', desc);
    meta('name', 'robots', noindex ? 'noindex,nofollow' : (s.seo?.robots || 'index,follow'));
    meta('property', 'og:site_name', site); meta('property', 'og:type', type); meta('property', 'og:title', full); meta('property', 'og:description', desc); meta('property', 'og:url', url); meta('property', 'og:image', img);
    meta('name', 'twitter:card', img ? 'summary_large_image' : 'summary'); meta('name', 'twitter:title', full); meta('name', 'twitter:description', desc); meta('name', 'twitter:image', img);
    if (!noindex) { const [c, created] = upsert('link[rel="canonical"]', () => { const l = document.createElement('link'); l.rel = 'canonical'; return l; }); const prev = c.getAttribute('href'); c.setAttribute('href', url); restore.push(() => (created ? c.remove() : prev ? c.setAttribute('href', prev) : c.removeAttribute('href'))); }
    if (ld) { const sc = document.createElement('script'); sc.type = 'application/ld+json'; sc.dataset.seo = '1'; sc.textContent = ld; document.head.appendChild(sc); restore.push(() => sc.remove()); }
    return () => { restore.forEach(f => f()); document.title = prevTitle; };
  }, [title, description, image, noindex, type, path, ld, site, s.seo?.metaDescription, s.seo?.robots, s.seo?.ogImage]); // eslint-disable-line
}
export { PRIVATE_NOINDEX };
