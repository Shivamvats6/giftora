import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Package, MessageSquareText } from 'lucide-react';
import api from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { money, dateFmt } from '../../lib/format';
import { Badge, EmptyState, ErrorState, Skeleton, Tabs } from '../../components/ui';
import { useFetch, usePageTitle } from '../../components/store/hooks';
import { PageHead } from '../../components/store/Section';

const TONE = { new: 'info', 'in-review': 'warning', 'quote-sent': 'orange', confirmed: 'info', processing: 'info', completed: 'success', closed: 'neutral', cancelled: 'neutral' };

export default function Orders() {
  usePageTitle('Orders & Enquiries', { noindex: true });
  const { user } = useApp();
  const [tab, setTab] = useState('all');
  const { data, loading, error, reload } = useFetch(() => user ? Promise.all([api.get('/orders/my').then(r => r.data), api.get('/enquiries/my').then(r => r.data)]) : Promise.resolve([[], []]), [user?.id]);
  const title = 'Orders & Enquiries';
  if (!user) return <><PageHead title={title} /><div className="container"><EmptyState icon={Package} title="Sign in to see your orders and enquiries" action={<Link to="/login" state={{ from: '/orders' }} className="btn btn-primary">Sign in</Link>} /></div></>;
  const [orders = [], enquiries = []] = data || [];
  const rows = [...orders.map(o => ({ kind: 'order', at: o.createdAt, o })), ...enquiries.map(e => ({ kind: 'enquiry', at: e.lastUpdateAt || e.createdAt, e }))].sort((a, b) => new Date(b.at) - new Date(a.at)).filter(r => tab === 'all' || (tab === 'orders' ? r.kind === 'order' : r.kind === 'enquiry'));
  const unread = enquiries.filter(e => e.unread).length;
  return <><PageHead title={title} subtitle="Track your orders, enquiries and every update from our team." />
    <div className="container">
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'all', label: 'All' }, { value: 'orders', label: 'Orders', count: orders.length }, { value: 'enquiries', label: unread ? `Enquiries · ${unread} new` : 'Enquiries', count: enquiries.length }]} />
      <div style={{ height: 14 }} />
      {loading ? <div className="stack">{[0, 1, 2].map(i => <Skeleton key={i} h={92} r={20} />)}</div> : error ? <ErrorState text={error} onRetry={reload} />
        : !rows.length ? <EmptyState icon={Package} title="Nothing here yet" text="Your orders and enquiries will appear here after you check out." action={<Link to="/shop" className="btn btn-primary">Explore gifts</Link>} />
        : <div className="stack">{rows.map(r => r.kind === 'order'
          ? <Link key={r.o._id} to={`/orders/${r.o._id}`} className="st-order card">
            <div><b className="num">{r.o.orderNumber}</b><span className="muted">{dateFmt(r.o.createdAt)} · {r.o.items.reduce((n, i) => n + i.quantity, 0)} item(s)</span></div>
            <div className="st-order-r"><b className="num">{money(r.o.total)}</b><span className="row" style={{ gap: 6 }}><Badge status={r.o.orderStatus} /><Badge status={r.o.paymentStatus} /></span></div><ChevronRight size={18} className="muted" /></Link>
          : <Link key={r.e._id} to={`/enquiries/${r.e._id}`} className={`st-order card ${r.e.unread ? 'st-unread' : ''}`}>
            <div><b className="num"><MessageSquareText size={14} style={{ verticalAlign: -2, marginRight: 6 }} />{r.e.reference}</b><span className="muted">Enquiry · {dateFmt(r.e.createdAt)}{r.e.items?.length ? ` · ${r.e.items.reduce((n, i) => n + i.quantity, 0)} item(s)` : ''}{r.e.orderNumber ? ` · Order ${r.e.orderNumber}` : ''}</span></div>
            <div className="st-order-r"><b className="num">{r.e.estimatedTotal || r.e.finalTotal ? money(r.e.finalTotal ?? r.e.estimatedTotal) : ''}</b><span className="row" style={{ gap: 6 }}>{r.e.unread && <Badge tone="orange">New update</Badge>}<Badge tone={TONE[r.e.status]}>{r.e.statusLabel}</Badge></span></div><ChevronRight size={18} className="muted" /></Link>)}</div>}
    </div></>;
}
