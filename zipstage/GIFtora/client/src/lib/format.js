export const money = (n, opts = {}) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2, ...opts })}`;
export const compact = n => Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(n || 0));
export const dateFmt = (d, withTime = false) => d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) }) : '—';
export const timeAgo = d => {
  if (!d) return '';
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)}m ago`; if (s < 86400) return `${Math.floor(s / 3600)}h ago`; if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return dateFmt(d);
};
export const titleCase = s => String(s || '').replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
export const initials = n => String(n || '?').split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
export const productPrice = (p, denom) => { const d = denom ?? p.denominations?.[0] ?? p.price ?? 0; return Math.round(d * (1 - (p.discount || 0) / 100) * 100) / 100; };
export const TYPE_LABEL = { 'gift-card': 'Gift card', 'prepaid-card': 'Prepaid card', 'travel-card': 'Travel & experience', coupon: 'Coupon', benefit: 'Employee benefit' };
export const debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
