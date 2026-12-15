import { Link, Navigate } from 'react-router-dom';
import { ChevronRight, Package } from 'lucide-react';
import api from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { money, dateFmt } from '../../lib/format';
import { Badge, EmptyState, ErrorState, Skeleton } from '../../components/ui';
import { useFetch, usePageTitle } from '../../components/store/hooks';
import { PageHead } from '../../components/store/Section';

export default function Orders() {
  usePageTitle('My orders');
  const { user } = useApp();
  const { data, loading, error, reload } = useFetch(() => (user ? api.get('/orders/my').then(r => r.data) : Promise.resolve([])), [user?.id]);
  if (!user) return <><PageHead title="My orders" /><div className="container"><EmptyState icon={Package} title="Sign in to see your orders" action={<Link to="/login" state={{ from: '/orders' }} className="btn btn-primary">Sign in</Link>} /></div></>;
  return <><PageHead title="My orders" subtitle="Track payments and delivery." />
    <div className="container">{loading ? <div className="stack">{[0, 1, 2].map(i => <Skeleton key={i} h={92} r={20} />)}</div> : error ? <ErrorState text={error} onRetry={reload} />
      : !data.length ? <EmptyState icon={Package} title="No orders yet" text="Your orders will appear here after you check out." action={<Link to="/shop" className="btn btn-primary">Explore gifts</Link>} />
      : <div className="stack">{data.map(o => <Link key={o._id} to={`/orders/${o._id}`} className="st-order card">
        <div><b className="num">{o.orderNumber}</b><span className="muted">{dateFmt(o.createdAt)} · {o.items.reduce((n, i) => n + i.quantity, 0)} item(s)</span></div>
        <div className="st-order-r"><b className="num">{money(o.total)}</b><span className="row" style={{ gap: 6 }}><Badge status={o.orderStatus} /><Badge status={o.paymentStatus} /></span></div><ChevronRight size={18} className="muted" /></Link>)}</div>}</div></>;
}
