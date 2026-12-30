import { Link, Navigate, useParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import api, { errMsg, mediaUrl } from '../../lib/api';
import { money, dateFmt } from '../../lib/format';
import { Badge, Button, ErrorState, Skeleton, useConfirm, useToast } from '../../components/ui';
import { useFetch, usePageTitle } from '../../components/store/hooks';
import { usePayment } from '../../components/store/usePayment';
import GiftCardArt from '../../components/store/GiftCardArt';
import { PageHead } from '../../components/store/Section';

export default function OrderDetail() {
  const { id } = useParams(); const { user, settings } = useApp(); const pay = usePayment(); const confirm = useConfirm(); const toast = useToast();
  const { data: o, loading, error, reload } = useFetch(() => api.get(`/orders/${id}`).then(r => r.data), [id]);
  usePageTitle(o ? `Order ${o.orderNumber}` : 'Order', { noindex: true });
  if (!user) return <Navigate to="/login" replace state={{ from: `/orders/${id}` }} />;
  if (loading) return <div className="container"><Skeleton h={320} r={24} /></div>;
  if (error) return <div className="container"><ErrorState text={error} onRetry={reload} /></div>;
  const paid = o.paymentStatus === 'paid'; const open = !paid && !['cancelled', 'refunded'].includes(o.orderStatus);
  const cancel = async () => { if (!(await confirm({ title: 'Cancel this order?', message: 'This order has not been paid. It will be cancelled.', confirmText: 'Cancel order', cancelText: 'Keep order', danger: true }))) return; try { await api.post(`/orders/${o._id}/cancel`); toast.success('Order cancelled'); reload(); } catch (e) { toast.error(errMsg(e)); } };
  return <><PageHead title={`Order ${o.orderNumber}`} subtitle={`Placed ${dateFmt(o.createdAt, true)}`}><div className="row row-wrap" style={{ marginTop: 10 }}><Badge status={o.orderStatus} /><Badge status={o.paymentStatus} /></div></PageHead>
    <div className="container st-cols">
      <div className="st-col-main stack" style={{ gap: 18 }}>
        <div className="card">{o.items.map((i, k) => <div className="st-line" key={k}><div className="st-line-art">{i.image ? <img src={mediaUrl(i.image)} alt="" /> : <GiftCardArt name={i.name} />}</div><div className="st-line-body"><span className="st-line-name">{i.name}</span><span className="muted">{money(i.denomination)} value · Qty {i.quantity}</span>{i.recipientEmail && <span className="muted">For {i.recipientName || i.recipientEmail}</span>}<div className="st-line-foot"><span /><b className="num">{money(i.unitPrice * i.quantity)}</b></div></div></div>)}</div>
        {o.history?.length > 0 && <div className="card card-pad"><h3>Timeline</h3><ol className="st-timeline">{[...o.history].reverse().map((h, k) => <li key={k}><i /><div><b>{String(h.status).replace(/^\w/, c => c.toUpperCase())}</b>{h.note && <span className="muted"> · {h.note}</span>}<small>{dateFmt(h.at, true)}</small></div></li>)}</ol></div>}
      </div>
      <aside className="st-col-side stack">
        <div className="card card-pad"><dl className="st-sum"><div><dt>Subtotal</dt><dd className="num">{money(o.subtotal)}</dd></div>{o.discount > 0 && <div className="good"><dt>Discount{o.couponCode ? ` (${o.couponCode})` : ''}</dt><dd className="num">−{money(o.discount)}</dd></div>}{o.shipping > 0 && <div><dt>Delivery</dt><dd className="num">{money(o.shipping)}</dd></div>}{o.tax > 0 && <div><dt>Tax</dt><dd className="num">{money(o.tax)}</dd></div>}<div className="tot"><dt>Total</dt><dd className="num">{money(o.total)}</dd></div></dl></div>
        {(o.payment?.razorpayPaymentId || o.payment?.failureReason) && <div className="card card-pad"><h4>Payment</h4><dl className="st-kv left">{o.payment.method && <div><dt>Method</dt><dd>{o.payment.method}</dd></div>}{o.payment.razorpayPaymentId && <div><dt>Transaction ID</dt><dd className="num">{o.payment.razorpayPaymentId}</dd></div>}{o.payment.failureReason && <div><dt>Note</dt><dd>{o.payment.failureReason}</dd></div>}</dl></div>}
        {open && <div className="stack">{settings.payment?.onlineEnabled && <Button size="lg" block loading={pay.busy} onClick={() => pay.retry(o._id)}>Pay now</Button>}<Button variant="outline" block onClick={cancel}>Cancel order</Button></div>}
        <Link to="/contact" className="st-link" style={{ textAlign: 'center' }}>Need help with this order?</Link>
      </aside></div></>;
}
