import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { CheckCircle2, LockKeyhole, Send, ShieldCheck, ShoppingBag } from 'lucide-react';
import api, { errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { Button, EmptyState, Input, Textarea, useToast } from '../../components/ui';
import { usePageTitle } from '../../components/store/hooks';
import { estimate, getCoupon } from '../../components/store/pricing';
import { usePayment } from '../../components/store/usePayment';
import { PageHead } from '../../components/store/Section';
import { CartLine, Summary } from './Cart';

export default function Checkout() {
  usePageTitle('Checkout', { noindex: true });
  const { user, cart, cartSubtotal, settings } = useApp(); const toast = useToast(); const nav = useNavigate();
  const pay = usePayment();
  const [mode, setMode] = useState(settings.payment?.onlineEnabled ? 'pay' : 'enquiry');
  useEffect(() => setMode(settings.payment?.onlineEnabled ? 'pay' : 'enquiry'), [settings.payment?.onlineEnabled]);
  const coupon = getCoupon();
  const [quote, setQuote] = useState(null); const [qErr, setQErr] = useState('');
  const [form, setForm] = useState({ recipientName: '', recipientEmail: '', giftMessage: '' });
  const [eq, setEq] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '', company: '', message: '', website: '' });
  const [sent, setSent] = useState(null); const [sentId, setSentId] = useState(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const items = cart.map(i => ({ productId: i.product._id, denomination: i.denomination, quantity: i.quantity, recipientName: form.recipientName, recipientEmail: form.recipientEmail }));
  const key = JSON.stringify(cart.map(i => [i.key, i.quantity])) + (coupon?.code || '');
  useEffect(() => { if (!user || !cart.length) return; setQErr(''); api.post('/orders/quote', { items, couponCode: coupon?.code }).then(r => setQuote(r.data)).catch(e => { setQuote(null); setQErr(errMsg(e)); }); }, [key, user?.id]); // eslint-disable-line

  if (!user) return <Navigate to="/login" replace state={{ from: '/checkout' }} />;
  if (sent) return <div className="container"><div className="st-done card card-pad"><span className="st-done-ico"><CheckCircle2 size={34} /></span><h1>Enquiry sent</h1><p className="muted">Reference <b className="num">{sent}</b>. Our team will contact you at {eq.email} shortly with next steps.</p>{sentId && <p className="muted">You can follow every update on your Orders &amp; Enquiries page.</p>}{sentId && <Link className="btn btn-primary" to={`/enquiries/${sentId}`}>Track this enquiry</Link>}<Link className={`btn ${sentId ? 'btn-outline' : 'btn-primary'}`} to="/shop">Continue exploring</Link></div></div>;
  if (!cart.length) return <><PageHead title="Checkout" /><div className="container"><EmptyState icon={ShoppingBag} title="Your cart is empty" action={<Link to="/shop" className="btn btn-primary">Explore gifts</Link>} /></div></>;
  const totals = quote || estimate(cartSubtotal, coupon?.discount || 0, settings.checkout);

  const doPay = async e => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const { data } = await api.post('/orders', { items, couponCode: coupon?.code, giftMessage: form.giftMessage }); await pay.run(data); }
    catch (x) { if (x.response?.data?.code === 'ONLINE_PAYMENTS_DISABLED') { setMode('enquiry'); toast.info('Online payment is unavailable right now. Send us an enquiry instead.'); } else setErr(errMsg(x)); }
    finally { setBusy(false); }
  };
  const doEnquiry = async e => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const { data } = await api.post('/enquiries', { ...eq, source: 'checkout', items: cart.map(i => ({ productId: i.product._id, denomination: i.denomination, quantity: i.quantity })) }); setSent(data.reference); setSentId(data.tracked ? data.id : null); nav('.', { replace: true }); }
    catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  const p = settings.payment || {};
  return <><PageHead title="Checkout" subtitle={mode === 'pay' ? 'Review your gifts and pay securely.' : 'Tell us what you need and we will send a quote.'} />
    <div className="container st-cols">
      <div className="st-col-main stack" style={{ gap: 18 }}>
        {mode === 'pay' ? <form id="payform" onSubmit={doPay} className="card card-pad stack">
          <h3>Gift details <span className="muted" style={{ fontWeight: 500, fontSize: 13 }}>optional</span></h3>
          <div className="form-grid cols-2"><Input label="Recipient name" value={form.recipientName} onChange={e => setForm({ ...form, recipientName: e.target.value })} /><Input label="Recipient email" type="email" value={form.recipientEmail} onChange={e => setForm({ ...form, recipientEmail: e.target.value })} hint="We will note this on the order." /></div>
          {settings.checkout?.giftMessageEnabled !== false && <Textarea label="Gift message" maxLength={500} value={form.giftMessage} onChange={e => setForm({ ...form, giftMessage: e.target.value })} />}
          {p.instructions && <p className="st-note"><LockKeyhole size={16} />{p.instructions}</p>}
          {settings.checkout?.termsNote && <p className="muted" style={{ fontSize: 13, margin: 0 }}>{settings.checkout.termsNote} <Link to="/refund-policy" className="st-link">Refund policy</Link></p>}
        </form> : <form id="enqform" onSubmit={doEnquiry} className="card card-pad stack">
          <div><h3 style={{ marginBottom: 4 }}>{p.enquiryTitle || 'Online payments are paused'}</h3><p className="muted" style={{ margin: 0 }}>{p.enquiryText || 'Share your requirements and our team will contact you.'}</p></div>
          <div className="form-grid cols-2"><Input label="Name" required value={eq.name} onChange={e => setEq({ ...eq, name: e.target.value })} /><Input label="Email" type="email" required value={eq.email} onChange={e => setEq({ ...eq, email: e.target.value })} />
            <Input label="Phone" type="tel" value={eq.phone} onChange={e => setEq({ ...eq, phone: e.target.value })} /><Input label="Company (optional)" value={eq.company} onChange={e => setEq({ ...eq, company: e.target.value })} /></div>
          <Textarea label="Requirements" placeholder="Quantities, delivery date, branding, anything else we should know" value={eq.message} onChange={e => setEq({ ...eq, message: e.target.value })} />
          <input name="website" value={eq.website} onChange={e => setEq({ ...eq, website: e.target.value })} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: '-9999px', opacity: 0 }} />
        </form>}
        {err && <div className="form-error" role="alert">{err}</div>}
        <div className="card">{cart.map(it => <CartLine key={it.key} it={it} editable={false} />)}</div>
      </div>
      <aside className="st-col-side"><div className="card card-pad stack">
        {qErr && mode === 'pay' && <div className="form-error" role="alert">{qErr}</div>}
        <Summary totals={totals} coupon={coupon} label={mode === 'pay' ? 'Total to pay' : 'Estimated total'} />
        {mode === 'pay' ? <Button type="submit" form="payform" size="lg" block icon={LockKeyhole} loading={busy || pay.busy} disabled={!!qErr}>Pay {`₹${Number(totals.total).toLocaleString('en-IN')}`}</Button>
          : <Button type="submit" form="enqform" size="lg" block icon={Send} loading={busy}>{p.enquiryButton || 'Send Enquiry'}</Button>}
        <p className="st-note" style={{ justifyContent: 'center' }}><ShieldCheck size={16} />{mode === 'pay' ? 'Payments are verified on our server.' : 'No payment is taken now.'}</p>
      </div></aside>
    </div></>;
}
