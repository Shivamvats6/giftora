import { Link } from 'react-router-dom';
import { Settings2 } from 'lucide-react';
import { DataTable, EmptyState, SearchInput, Select, StatusBadge } from '../../components/ui';
import { PageHeader, useList } from '../../components/admin/kit';
import { Button } from '../../components/ui';
import { dateFmt, money } from '../../lib/format';
import { useApp } from '../../context/AppContext';

export default function Payments() {
  const list = useList('/admin/payments'); const { can } = useApp(); const p = list.params;
  const cols = [
    { key: 'orderNumber', label: 'Order', primary: true, render: o => <Link to={`/admin/orders/${o._id}`} onClick={e => e.stopPropagation()}><b className="num">{o.orderNumber}</b></Link> },
    { key: 'customer', label: 'Customer', render: o => <div><b>{o.customer?.name}</b><div className="muted" style={{ fontSize: 12.5 }}>{o.customer?.email}</div></div> },
    { key: 'total', label: 'Amount', render: o => <b className="num">{money(o.total)}</b> },
    { key: 'paymentStatus', label: 'Status', render: o => <div><StatusBadge status={o.paymentStatus} />{o.payment?.failureReason && <div className="muted" style={{ fontSize: 12 }}>{o.payment.failureReason}</div>}</div> },
    { key: 'ids', label: 'Razorpay IDs', render: o => <div className="muted num" style={{ fontSize: 12, wordBreak: 'break-all' }}>{o.payment?.razorpayPaymentId || o.payment?.razorpayOrderId || '—'}</div> },
    { key: 'mode', label: 'Mode', render: o => o.paymentMode || '—' },
    { key: 'createdAt', label: 'Date', render: o => dateFmt(o.payment?.paidAt || o.createdAt, true) }];
  return <>
    <PageHeader title="Payments" sub="Online transactions processed through Razorpay." actions={can('settings.payment') && <Button as={Link} to="/admin/settings/payment" variant="outline" icon={Settings2}>Gateway settings</Button>} />
    <div className="ad-toolbar"><SearchInput className="ad-search" value={p.search || ''} onChange={v => list.set({ search: v })} placeholder="Order number, email, payment ID" /><Select aria-label="Status" value={p.status || ''} onChange={e => list.set({ status: e.target.value })} placeholder="All statuses" options={['created', 'paid', 'failed', 'cancelled', 'refunded', 'pending'].map(v => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))} /></div>
    <div className="card"><DataTable columns={cols} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} empty={<EmptyState title="No payments yet" text="Transactions appear after customers pay online." />} /></div></>;
}
