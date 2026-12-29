import { useNavigate } from 'react-router-dom';
import { Download } from 'lucide-react';
import { download, errMsg } from '../../lib/api';
import { Button, DataTable, EmptyState, SearchInput, Select, StatusBadge, useToast } from '../../components/ui';
import { PageHeader, useList } from '../../components/admin/kit';
import { dateFmt, money } from '../../lib/format';

export const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'completed', 'cancelled', 'refunded'];
export const PAYMENT_STATUSES = ['pending', 'created', 'paid', 'failed', 'cancelled', 'refunded', 'offline', 'demo'];
const opts = a => a.map(v => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }));

export default function Orders() {
  const list = useList('/admin/orders'); const nav = useNavigate(); const toast = useToast(); const p = list.params;
  const cols = [
    { key: 'orderNumber', label: 'Order', primary: true, render: o => <div><b className="num">{o.orderNumber}</b><div className="muted" style={{ fontSize: 12.5 }}>{dateFmt(o.createdAt, true)}{o.paymentMethod === 'enquiry' ? ' · From enquiry' : ''}</div></div> },
    { key: 'customer', label: 'Customer', render: o => <div><b>{o.customer?.name}</b><div className="muted" style={{ fontSize: 12.5 }}>{o.customer?.email}</div></div> },
    { key: 'items', label: 'Items', render: o => <span className="num">{o.items?.reduce((a, i) => a + i.quantity, 0)}</span> },
    { key: 'total', label: 'Total', render: o => <b className="num">{money(o.total)}</b> },
    { key: 'paymentStatus', label: 'Payment', render: o => <StatusBadge status={o.paymentStatus} /> },
    { key: 'orderStatus', label: 'Status', render: o => <StatusBadge status={o.orderStatus} /> }];
  return <>
    <PageHeader title="Orders" sub="Track, update and export customer orders." actions={<Button variant="outline" icon={Download} onClick={() => download('/admin/orders/export', p, 'orders.csv').catch(e => toast.error(errMsg(e)))}>Export CSV</Button>} />
    <div className="ad-toolbar"><SearchInput className="ad-search" value={p.search || ''} onChange={v => list.set({ search: v })} placeholder="Order number, name, email, phone" />
      <Select aria-label="Order status" value={p.status || ''} onChange={e => list.set({ status: e.target.value })} placeholder="All statuses" options={opts(ORDER_STATUSES)} />
      <Select aria-label="Source" value={p.source || ''} onChange={e => list.set({ source: e.target.value })} placeholder="All sources" options={[{ value: 'online', label: 'Online orders' }, { value: 'enquiry', label: 'From enquiries' }]} />
      <Select aria-label="Payment status" value={p.paymentStatus || ''} onChange={e => list.set({ paymentStatus: e.target.value })} placeholder="All payments" options={opts(PAYMENT_STATUSES)} />
      <input type="date" className="input" aria-label="From date" value={p.from || ''} onChange={e => list.set({ from: e.target.value })} /><input type="date" className="input" aria-label="To date" value={p.to || ''} onChange={e => list.set({ to: e.target.value })} /></div>
    <div className="card"><DataTable columns={cols} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onRowClick={o => nav(`/admin/orders/${o._id}`)} empty={<EmptyState title="No orders found" text="Orders appear here as soon as customers check out." />} /></div>
  </>;
}
