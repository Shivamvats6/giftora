import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import api, { TOKEN_KEY, mediaUrl } from '../lib/api';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const FONT = { Manrope: "'Manrope Variable','Manrope'", 'Plus Jakarta Sans': "'Plus Jakarta Sans Variable','Plus Jakarta Sans'", Inter: "'Inter Variable','Inter'" };

const EMPTY_STORE = { settings: { siteName: 'GIFtora', tagline: 'Gifts. Vouchers. Possibilities.', payment: { onlineEnabled: false }, otp: {}, checkout: {}, social: {}, pages: {} }, banners: [], categories: [], brands: [], sections: [], products: [], featured: [], trending: [], bestsellers: [], offers: [] };

function applyTheme(s) {
  const root = document.documentElement.style;
  if (s.primaryColor) root.setProperty('--violet', s.primaryColor);
  if (s.accentColor) root.setProperty('--orange', s.accentColor);
  if (s.navyColor) root.setProperty('--navy', s.navyColor);
  if (FONT[s.headingFont]) root.setProperty('--font-display', FONT[s.headingFont] + ',system-ui,sans-serif');
  if (FONT[s.bodyFont]) root.setProperty('--font-ui', FONT[s.bodyFont] + ',system-ui,sans-serif');
  if (FONT[s.uiFont]) root.setProperty('--font-text', FONT[s.uiFont] + ',system-ui,sans-serif');
  const title = s.seo?.metaTitle || `${s.siteName} — ${s.tagline || ''}`;
  if (!document.title || document.title.startsWith('GIFtora') || document.title === title) document.title = title;
  const set = (sel, attrs) => { let el = document.head.querySelector(sel); if (!el) { el = document.createElement(sel.startsWith('meta') ? 'meta' : 'link'); document.head.appendChild(el); } Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v)); };
  if (s.seo?.metaDescription) set('meta[name="description"]', { name: 'description', content: s.seo.metaDescription });
  if (s.seo?.keywords) set('meta[name="keywords"]', { name: 'keywords', content: s.seo.keywords });
  if (s.seo?.robots) set('meta[name="robots"]', { name: 'robots', content: s.seo.robots });
  if (s.seo?.ogImage) set('meta[property="og:image"]', { property: 'og:image', content: mediaUrl(s.seo.ogImage) });
  if (s.favicon) {
    const href = mediaUrl(s.favicon); const ext = (s.favicon.split('?')[0].split('.').pop() || '').toLowerCase();
    const type = { svg: 'image/svg+xml', png: 'image/png', ico: 'image/x-icon', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' }[ext];
    document.head.querySelectorAll('link[rel="icon"],link[rel="shortcut icon"],link[rel="apple-touch-icon"]').forEach(n => n.remove());
    [['icon', type], ['apple-touch-icon', null]].forEach(([rel, ty]) => { const l = document.createElement('link'); l.rel = rel; l.href = href; if (ty) l.type = ty; document.head.appendChild(l); });
  }
  if (s.primaryColor) set('meta[name="theme-color"]', { name: 'theme-color', content: s.navyColor || '#171329' });
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => read('giftora_user', null));
  const [cart, setCart] = useState(() => read('giftora_cart', []));
  const [wishIds, setWishIds] = useState(() => read('giftora_wishlist', []));
  const [store, setStore] = useState(EMPTY_STORE);
  const [loading, setLoading] = useState(true);
  const [storeError, setStoreError] = useState(false);
  const userRef = useRef(user); userRef.current = user;

  const refreshStore = useCallback(async () => {
    try { const { data } = await api.get('/storefront'); setStore({ ...EMPTY_STORE, ...data }); applyTheme(data.settings || {}); setStoreError(false); try { localStorage.setItem('giftora_logo', data.settings?.logo ? mediaUrl(data.settings.logo) : ''); } catch { /* */ } }
    catch { setStoreError(true); } finally { setLoading(false); }
  }, []);
  useEffect(() => { refreshStore(); }, [refreshStore]);
  // Premium preloader: stays at least ~1.2s from page start, then fades and lets the page animations begin.
  useEffect(() => {
    if (loading) return undefined;
    const el = document.getElementById('splash');
    if (!el) { document.body.classList.remove('is-booting'); return undefined; }
    const wait = Math.max(0, 1200 - performance.now()); let t2;
    const t1 = setTimeout(() => { el.classList.add('hide'); document.body.classList.remove('is-booting'); t2 = setTimeout(() => el.remove(), 700); }, wait);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [loading]);
  useEffect(() => write('giftora_cart', cart), [cart]);
  useEffect(() => write('giftora_wishlist', wishIds), [wishIds]);

  const setSession = useCallback(({ token, user: u }) => { try { localStorage.setItem(TOKEN_KEY, token); } catch { /* */ } write('giftora_user', u); setUser(u); }, []);
  const logout = useCallback(() => { try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem('giftora_user'); } catch { /* */ } setUser(null); }, []);
  const refreshUser = useCallback(async () => { try { const { data } = await api.get('/auth/me'); write('giftora_user', data.user); setUser(data.user); return data.user; } catch { return null; } }, []);

  // Validate the stored session on load and react to expiry.
  useEffect(() => { if (localStorage.getItem(TOKEN_KEY)) refreshUser(); const h = () => logout(); window.addEventListener('giftora:unauthorized', h); return () => window.removeEventListener('giftora:unauthorized', h); }, [refreshUser, logout]);

  // Wishlist sync: merge guest list into the account on sign-in.
  useEffect(() => {
    if (!user) return;
    (async () => { try { const { data } = await api.get('/wishlist'); const merged = [...new Set([...data.ids, ...read('giftora_wishlist', [])])]; setWishIds(merged); if (merged.length !== data.ids.length) await api.put('/wishlist', { ids: merged }); } catch { /* keep local */ } })();
  }, [user?.id]); // eslint-disable-line

  const login = async (email, password) => { const { data } = await api.post('/auth/login', { email, password }); setSession(data); return data.user; };
  const register = async payload => { const { data } = await api.post('/auth/register', payload); setSession(data); return data.user; };

  // ----- cart -----
  const addToCart = (product, denomination, quantity = 1, extra = {}) => setCart(old => {
    const d = Number(denomination || product.denominations?.[0] || product.price); const key = `${product._id}:${d}`; const max = store.settings.checkout?.maxQtyPerItem || 10;
    const snap = { _id: product._id, name: product.name, image: product.image, brandName: product.brandName, type: product.type, discount: product.discount, slug: product.slug };
    const found = old.find(x => x.key === key);
    return found ? old.map(x => x.key === key ? { ...x, quantity: Math.min(max, x.quantity + quantity), ...extra } : x) : [...old, { key, product: snap, denomination: d, quantity: Math.min(max, quantity), ...extra }];
  });
  const updateQty = (key, quantity) => setCart(old => old.map(x => x.key === key ? { ...x, quantity: Math.max(1, Math.min(store.settings.checkout?.maxQtyPerItem || 10, quantity)) } : x));
  const updateCartItem = (key, patch) => setCart(old => old.map(x => x.key === key ? { ...x, ...patch } : x));
  const removeFromCart = key => setCart(old => old.filter(x => x.key !== key));
  const clearCart = () => setCart([]);
  const unit = i => Math.round(i.denomination * (1 - (i.product.discount || 0) / 100) * 100) / 100;
  const cartCount = cart.reduce((n, x) => n + x.quantity, 0);
  const cartSubtotal = cart.reduce((n, x) => n + unit(x) * x.quantity, 0);

  // ----- wishlist -----
  const isWishlisted = id => wishIds.includes(id);
  const toggleWishlist = async product => {
    const id = product._id; const on = wishIds.includes(id);
    setWishIds(w => on ? w.filter(x => x !== id) : [...w, id]);
    if (userRef.current) { try { await (on ? api.delete(`/wishlist/${id}`) : api.post(`/wishlist/${id}`)); } catch { setWishIds(w => on ? [...w, id] : w.filter(x => x !== id)); } }
    return !on;
  };

  const perms = user?.permissions || [];
  const isStaff = !!user && user.role !== 'customer';
  const can = p => isStaff && (perms.includes('*') || perms.includes(p));

  const value = useMemo(() => ({ user, isStaff, can, loading, storeError, store, settings: store.settings, refreshStore, refreshUser, setSession, login, register, logout,
    cart, cartCount, cartSubtotal, cartUnit: unit, addToCart, updateQty, updateCartItem, removeFromCart, clearCart, wishIds, isWishlisted, toggleWishlist, setWishIds }),
  [user, loading, storeError, store, cart, wishIds]); // eslint-disable-line
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
