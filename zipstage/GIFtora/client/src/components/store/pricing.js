import { productPrice } from '../../lib/format';

/** Selectable amounts for a product: active variants, else denominations, else the base price. */
export function getOptions(p) {
  const vs = (p.variants || []).filter(v => v.active !== false);
  if (vs.length) return vs.map(v => ({ value: v.value, label: v.label || `₹${v.value.toLocaleString('en-IN')}`, soldOut: v.stock === 0 }));
  if (p.denominations?.length) return p.denominations.map(v => ({ value: v, label: `₹${v.toLocaleString('en-IN')}` }));
  return [{ value: p.price || 0, label: `₹${Number(p.price || 0).toLocaleString('en-IN')}` }];
}
export const minDenom = p => Math.min(...getOptions(p).map(o => o.value));
export const fromPrice = p => productPrice(p, minDenom(p));
export const firstAvailable = p => (getOptions(p).find(o => !o.soldOut) || getOptions(p)[0]).value;

/** Client-side estimate mirroring the server's rules. The server quote at checkout is the source of truth. */
export function estimate(subtotal, discount, c = {}) {
  const taxable = Math.max(0, subtotal - discount);
  const shipping = c.deliveryFee && !(c.freeDeliveryAbove > 0 && subtotal >= c.freeDeliveryAbove) ? c.deliveryFee : 0;
  let tax = 0;
  if (c.taxEnabled && c.taxRate > 0) tax = Math.round((c.taxInclusive ? taxable - taxable / (1 + c.taxRate / 100) : (taxable * c.taxRate) / 100) * 100) / 100;
  const total = Math.round((taxable + shipping + (c.taxEnabled && !c.taxInclusive ? tax : 0)) * 100) / 100;
  return { subtotal, discount, tax, shipping, total };
}

export const getCoupon = () => { try { return JSON.parse(localStorage.getItem('giftora_coupon')) || null; } catch { return null; } };
export const setCoupon = c => { try { c ? localStorage.setItem('giftora_coupon', JSON.stringify(c)) : localStorage.removeItem('giftora_coupon'); } catch { /* */ } };
