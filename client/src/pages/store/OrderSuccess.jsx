import { Link, Navigate, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import api from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { money, dateFmt } from '../../lib/format';
import { Button, ErrorState, Skeleton } from '../../components/ui';
import { useFetch, usePageTitle } from '../../components/store/hooks';
import { usePayment } from '../../components/store/usePayment';

export default function OrderSuccess() {
  usePageTitle('Order status', { noindex: true });
  const { id } = useParams(); const { user, settings } = useApp(); const pay = usePayment();
  const { data: o, loading, error, reload } = useFetch(() => api.get(`/orders/${id}`).then(r => r.data), [id]);
  if (!user) return <Navigate to="/login" replace state={{ from: `/order-success/${id}` }} />;
  if (loading) return <div className="container"><Skeleton h={300} r={24} /></div>;
  if (error) return <div className="container"><ErrorState text={error} onRetry={reload} /></div>;
  const paid = o.paymentStatus === 'paid' || o.paymentStatus === 'demo';
  const failed = ['failed', 'cancelled'].includes(o.paymentStatus);
  const canRetry = !paid && !['cancelled', 'refunded'].includes(o.orderStatus) && settings.payment?.onlineEnabled;
  const Icon = paid ? CheckCircle2 : failed ? XCircle : Clock;
  return <div className="container"><div className="st-done card card-pad">
    <span className={`st-done-ico ${paid ? '' : failed ? 'bad' : 'wait'}`}><Icon size={34} /></span>
    <h1>{paid ? 'Thank you, your order is confirmed' : failed ? 'Payment was not completed' : 'Waiting for payment'}</h1>
    <p className="muted">{paid ? `A confirmation will be sent to ${o.customer?.email}.` : o.payment?.failureReason || 'Your order is saved. Complete the payment to confirm it.'}</p>
    <dl className="st-kv"><div><dt>Order</dt><dd className="num">{o.orderNumber}</dd></div><div><dt>Date</dt><dd>{dateFmt(o.createdAt, true)}</dd></div><div><dt>Total</dt><dd className="num">{money(o.total)}</dd></div>{o.payment?.razorpayPaymentId && <div><dt>Transaction ID</dt><dd className="num">{o.payment.razorpayPaymentId}</dd></div>}</dl>
    <div className="row row-wrap" style={{ justifyContent: 'center' }}>{canRetry && <Button size="lg" loading={pay.busy} onClick={() => pay.retry(o._id)}>{failed ? 'Try payment again' : 'Pay now'}</Button>}<Link className={`btn btn-${canRetry ? 'outline' : 'primary'} btn-lg`} to={`/orders/${o._id}`}>View order</Link><Link className="btn btn-ghost btn-lg" to="/shop">Keep shopping</Link></div>
  </div></div>;
}
