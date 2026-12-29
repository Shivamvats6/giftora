import { Download } from 'lucide-react';
import { download, errMsg } from '../../lib/api';
import { AreaChart, BarChart, Donut } from '../../components/charts';
import { Button, Card, CardHead, DataTable, EmptyState, Skeleton, ErrorState, useToast } from '../../components/ui';
import { PageHeader, StatTile, useList } from '../../components/admin/kit';
import api from '../../lib/api';
import { useEffect, useState } from 'react';
import { IndianRupee, ShoppingBag, Users, MessageSquareText, Receipt } from 'lucide-react';
import { money, titleCase } from '../../lib/format';

const iso = d => d.toISOString().slice(0, 10);
export default function Reports() {
  const [range, setRange] = useState({ from: iso(new Date(Date.now() - 29 * 864e5)), to: iso(new Date()) }); const [d, setD] = useState(null); const [err, setErr] = useState(''); const toast = useToast();
  const load = () => { setD(null); setErr(''); api.get('/admin/reports', { params: range }).then(r => setD(r.data)).catch(e => setErr(errMsg(e))); };
  useEffect(load, [range.from, range.to]); // eslint-disable-line
  return <><PageHeader title="Reports & analytics" sub="Sales and customer performance for any period." actions={<Button variant="outline" icon={Download} onClick={() => download('/admin/reports/export', range, 'sales-report.csv').catch(e => toast.error(errMsg(e)))}>Export CSV</Button>} />
    <div className="ad-toolbar"><label className="row" style={{ gap: 8 }}><span className="muted">From</span><input type="date" className="input" max={range.to} value={range.from} onChange={e => e.target.value && setRange({ ...range, from: e.target.value })} /></label><label className="row" style={{ gap: 8 }}><span className="muted">To</span><input type="date" className="input" min={range.from} max={iso(new Date())} value={range.to} onChange={e => e.target.value && setRange({ ...range, to: e.target.value })} /></label></div>
    {err ? <ErrorState text={err} onRetry={load} /> : !d ? <div className="stack"><Skeleton h={110} r={20} /><Skeleton h={300} r={20} /></div> : <div className="stack" style={{ gap: 20 }}>
      <div className="ad-tiles"><StatTile label="Revenue" value={money(d.totals.revenue)} icon={IndianRupee} spark={d.revenueByDay.map(x => x.revenue)} /><StatTile label="Paid orders" value={d.totals.paidOrders} icon={ShoppingBag} tone="orange" /><StatTile label="Average order" value={money(d.totals.avgOrderValue)} icon={Receipt} /><StatTile label="New customers" value={d.totals.newCustomers} icon={Users} tone="orange" spark={d.customersByDay.map(x => x.customers)} /><StatTile label="Enquiries" value={d.totals.enquiries} icon={MessageSquareText} /></div>
      <Card><CardHead title="Revenue" /><div className="card-pad"><AreaChart data={d.revenueByDay} height={260} /></div></Card>
      <div className="ad-grid-2"><Card><CardHead title="Orders by status" /><div className="card-pad">{d.ordersByStatus.length ? <Donut data={d.ordersByStatus.map(x => ({ label: titleCase(x.status), value: x.count }))} center={d.totals.orders} /> : <EmptyState title="No orders in this period" />}</div></Card>
        <Card><CardHead title="Payments" /><div className="card-pad">{d.paymentsByStatus.length ? <DataTable rows={d.paymentsByStatus} rowKey="status" columns={[{ key: 'status', label: 'Status', primary: true, render: x => titleCase(x.status) }, { key: 'count', label: 'Orders' }, { key: 'amount', label: 'Value', render: x => <span className="num">{money(x.amount)}</span> }]} /> : <EmptyState title="No payments in this period" />}</div></Card></div>
      <div className="ad-grid-2"><Card><CardHead title="New customers per day" /><div className="card-pad"><BarChart data={d.customersByDay} /></div></Card>
        <Card><CardHead title="Top products" /><div className="card-pad">{d.topProducts.length ? <DataTable rows={d.topProducts} rowKey="name" columns={[{ key: 'name', label: 'Product', primary: true }, { key: 'quantity', label: 'Sold' }, { key: 'revenue', label: 'Revenue', render: x => <span className="num">{money(x.revenue)}</span> }]} /> : <EmptyState title="No sales in this period" />}</div></Card></div>
    </div>}</>;
}
