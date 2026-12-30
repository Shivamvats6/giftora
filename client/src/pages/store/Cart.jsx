import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Tag, Trash2, X } from 'lucide-react';
import api, { errMsg, mediaUrl } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { money } from '../../lib/format';
import { Button, EmptyState, Input, useToast } from '../../components/ui';
import { usePageTitle } from '../../components/store/hooks';
import { estimate, getCoupon, setCoupon } from '../../components/store/pricing';
import GiftCardArt from '../../components/store/GiftCardArt';
import { PageHead } from '../../components/store/Section';
import { ShoppingBag } from 'lucide-react';

export function CartLine({ it, editable = true }) {
  const { updateQty, removeFromCart, cartUnit } = useApp();
  return <div className="st-line">
    <div className="st-line-art">{it.product.image ? <img src={mediaUrl(it.product.image)} alt="" /> : <GiftCardArt name={it.product.name} brand={it.product.brandName} type={it.product.type} />}</div>
    <div className="st-line-body"><Link to={`/product/${it.product.slug || it.product._id}`} className="st-line-name">{it.product.name}</Link><span className="muted">{money(it.denomination)} value{it.product.discount > 0 ? ` · ${it.product.discount}% off` : ''}</span>
      <div className="st-line-foot">{editable ? <div className="st-qty sm"><button onClick={() => updateQty(it.key, it.quantity - 1)} aria-label="Decrease"><Minus size={14} /></button><b className="num">{it.quantity}</b><button onClick={() => updateQty(it.key, it.quantity + 1)} aria-label="Increase"><Plus size={14} /></button></div> : <span className="muted">Qty {it.quantity}</span>}
        <b className="num">{money(cartUnit(it) * it.quantity)}</b></div></div>
    {editable && <button className="st-line-x" onClick={() => removeFromCart(it.key)} aria-label={`Remove ${it.product.name}`}><Trash2 size={17} /></button>}
  </div>;
}

export function useCoupon() {
  const { cartSubtotal, settings } = useApp(); const toast = useToast();
  const [c, setC] = useState(getCoupon); const [code, setCode] = useState(''); const [busy, setBusy] = useState(false);
  const enabled = settings.checkout?.couponsEnabled;
  // Re-validate when the cart total changes so a stale discount is never shown.
  useEffect(() => { if (!c) return; api.post('/coupons/validate', { code: c.code, subtotal: cartSubtotal }).then(r => { const n = { code: r.data.code, discount: r.data.discount }; if (n.discount !== c.discount) { setC(n); setCoupon(n); } }).catch(() => { setC(null); setCoupon(null); }); }, [cartSubtotal]); // eslint-disable-line
  const apply = async () => { if (!code.trim()) return; setBusy(true); try { const { data } = await api.post('/coupons/validate', { code, subtotal: cartSubtotal }); const n = { code: data.code, discount: data.discount }; setC(n); setCoupon(n); setCode(''); toast.success(`${data.code} applied`); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  const remove = () => { setC(null); setCoupon(null); };
  return { coupon: c, code, setCode, apply, remove, busy, enabled };
}

export function Summary({ totals, coupon, label = 'Estimated total' }) {
  const { settings } = useApp(); const ck = settings.checkout || {};
  return <dl className="st-sum"><div><dt>Subtotal</dt><dd className="num">{money(totals.subtotal)}</dd></div>
    {totals.discount > 0 && <div className="good"><dt>Discount{coupon ? ` (${coupon.code})` : ''}</dt><dd className="num">−{money(totals.discount)}</dd></div>}
    {totals.shipping > 0 && <div><dt>Delivery</dt><dd className="num">{money(totals.shipping)}</dd></div>}
    {ck.taxEnabled && totals.tax > 0 && <div><dt>{ck.taxLabel || 'Tax'}{ck.taxInclusive ? ' (included)' : ''}</dt><dd className="num">{money(totals.tax)}</dd></div>}
    <div className="tot"><dt>{label}</dt><dd className="num">{money(totals.total)}</dd></div></dl>;
}

export default function Cart() {
  usePageTitle('Your cart', { noindex: true });
  const { cart, cartSubtotal, settings, clearCart } = useApp(); const nav = useNavigate();
  const cp = useCoupon();
  const totals = estimate(cartSubtotal, cp.coupon?.discount || 0, settings.checkout);
  if (!cart.length) return <><PageHead title="Your cart" /><div className="container"><EmptyState icon={ShoppingBag} title="Your cart is empty" text="Add a gift card or experience and it will show up here." action={<Link to="/shop" className="btn btn-primary">Explore gifts</Link>} /></div></>;
  return <><PageHead title="Your cart" subtitle={`${cart.length} item${cart.length > 1 ? 's' : ''}`} />
    <div className="container st-cols">
      <div className="st-col-main card">{cart.map(it => <CartLine key={it.key} it={it} />)}<div style={{ padding: 14 }}><Button variant="ghost" size="sm" onClick={clearCart}>Clear cart</Button></div></div>
      <aside className="st-col-side"><div className="card card-pad stack">
        {cp.enabled && (cp.coupon ? <div className="st-coupon-on"><Tag size={16} /><span><b>{cp.coupon.code}</b> applied</span><button onClick={cp.remove} aria-label="Remove coupon"><X size={16} /></button></div>
          : <form className="row" onSubmit={e => { e.preventDefault(); cp.apply(); }}><Input placeholder="Coupon code" value={cp.code} onChange={e => cp.setCode(e.target.value.toUpperCase())} aria-label="Coupon code" /><Button type="submit" variant="outline" loading={cp.busy}>Apply</Button></form>)}
        <Summary totals={totals} coupon={cp.coupon} />
        <Button size="lg" block onClick={() => nav('/checkout')}>Continue to checkout</Button>
        <p className="muted" style={{ fontSize: 12.5, margin: 0, textAlign: 'center' }}>Final amount is confirmed by our server at checkout.</p></div></aside>
    </div></>;
}
