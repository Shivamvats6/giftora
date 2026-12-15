import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, Circle, CreditCard, IndianRupee, MessagesSquare, Package, Plus, ShoppingBag, Tag, Users, Clock, Image as ImageIcon } from 'lucide-react';
import api, { errMsg, mediaUrl } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { AreaChart, Donut } from '../../components/charts';
import { Badge, Button, Card, CardHead, DataTable, EmptyState, ErrorState, Skeleton, StatusBadge } from '../../components/ui';
import { PageHeader, StatTile } from '../../components/admin/kit';
import { compact, dateFmt, money, timeAgo, titleCase } from '../../lib/format';

function Setup() {
  const { can } = useApp(); const [rows, setRows] = useState(null);
  useEffect(() => {
    const get = async g => { try { return (await api.get(`/admin/settings/${g}`)).data; } catch { return null; } };
    (async () => {
      const [p, e, w, o] = await Promise.all([can('settings.payment') && get('payment'), can('settings.email') && get('email'), can('settings.whatsapp') && get('whatsapp'), can('settings.otp') && get('otp')]);
      const r = [];
      if (p) r.push({ k: 'pay', label: 'Online payments', ok: p.meta.onlineActive, text: p.meta.onlineActive ? `Razorpay is live in ${p.meta.activeMode} mode.` : p.values.onlineEnabled ? 'Enabled but Razorpay keys are missing for the selected mode.' : 'Off. Customers see the Send Enquiry form at checkout.', to: '/admin/settings/payment' });
      if (e) r.push({ k: 'mail', label: 'Email (SMTP)', ok: e.values.enabled && !!e.values.host, text: e.values.enabled && e.values.host ? 'Order and OTP emails can be sent.' : 'Not configured. Email OTP and order emails will not be delivered.', to: '/admin/settings/email' });
      if (w) r.push({ k: 'wa', label: 'WhatsApp Business', ok: w.values.enabled && !!w.values.phoneNumberId, text: w.values.enabled && w.values.phoneNumberId ? 'WhatsApp Cloud API is connected.' : 'Optional. Add Cloud API details to send WhatsApp updates.', to: '/admin/settings/whatsapp', optional: true });
      if (o) { const dev = o.values.emailProvider === 'console' || o.values.phoneProvider === 'console'; r.push({ k: 'otp', label: 'OTP verification', ok: !dev && (o.values.emailEnabled || o.values.phoneEnabled), text: dev ? 'A development provider is selected. Codes are not delivered to customers.' : 'Registration OTP is configured.', to: '/admin/settings/otp' }); }
      setRows(r);
    })();
  }, []); // eslint-disable-line
  if (!rows || rows.every(r => r.ok)) return null;
  const done = rows.filter(r => r.ok).length;
  return <Card className="ad-setup"><CardHead title="Finish setting up" sub={`${done} of ${rows.length} integrations ready`} /><ul>{rows.map(r => <li key={r.k}><Link to={r.to}>{r.ok ? <CheckCircle2 size={20} className="ok" /> : <Circle size={20} />}<span><b>{r.label}</b><small>{r.text}</small></span><ArrowRight size={16} /></Link></li>)}</ul></Card>;
}

export default function Dashboard() {
  const { can, user } = useApp(); const [d, setD] = useState(null); const [err, setErr] = useState('');
  const load = () => { setErr(''); api.get('/admin/overview').then(r => setD(r.data)).catch(e => setErr(errMsg(e))); };
  useEffect(load, []);
  if (err) return <><PageHeader title="Dashboard" /><Card><ErrorState text={err} onRetry={load} /></Card></>;
  if (!d) return <><PageHeader title="Dashboard" /><div className="ad-tiles">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} h={118} r={22} />)}</div><Skeleton h={300} r={22} style={{ marginTop: 20 }} /></>;
  const spark = d.revenueByDay.map(x => x.revenue);
  const statusData = d.ordersByStatus.map(x => ({ label: titleCase(x.status), value: x.count }));
  const hour = new Date().getHours();
  return <>
    <PageHeader title={`${hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}, ${user.name.split(' ')[0]}`} sub="Here is how the store did in the last 30 days." actions={can('products.manage') && <Button as={Link} to="/admin/products/new" icon={Plus}>Add product</Button>} />
    <Setup />
    <div className="ad-tiles">
      <StatTile label="Revenue" sub="30 days" value={money(d.totals.revenue)} icon={IndianRupee} spark={spark} />
      <StatTile label="Paid orders" sub="30 days" value={d.totals.paidOrders.toLocaleString('en-IN')} icon={ShoppingBag} spark={d.revenueByDay.map(x => x.orders)} />
      <StatTile label="Customers" sub={`${d.totals.newCustomers} new`} value={d.customers.toLocaleString('en-IN')} icon={Users} spark={d.customersByDay.map(x => x.customers)} tone="orange" />
      <Link to="/admin/orders" className="ad-tile card clickable"><div className="ad-tile-top"><span className="ad-tile-ico violet"><Clock size={19} /></span></div><div className="ad-tile-val num">{d.pendingOrders}</div><div className="ad-tile-label">Orders in progress</div></Link>
      <Link to="/admin/enquiries" className="ad-tile card clickable"><div className="ad-tile-top"><span className="ad-tile-ico orange"><MessagesSquare size={19} /></span></div><div className="ad-tile-val num">{d.newEnquiries}</div><div className="ad-tile-label">New enquiries</div></Link>
      <Link to="/admin/payments?status=failed" className="ad-tile card clickable"><div className="ad-tile-top"><span className={`ad-tile-ico ${d.failedPayments ? 'red' : 'violet'}`}><CreditCard size={19} /></span></div><div className="ad-tile-val num">{d.failedPayments}</div><div className="ad-tile-label">Failed payments · 7 days</div></Link>
    </div>
    <div className="ad-grid-main">
      <Card><CardHead title="Revenue" sub={`Paid orders, ${dateFmt(d.period.from)} – ${dateFmt(d.period.to)}`} />
        <div className="card-pad"><AreaChart data={d.revenueByDay} height={240} /></div></Card>
      <Card><CardHead title="Orders by status" />
        <div className="card-pad">{statusData.length ? <Donut data={statusData} center={d.totals.orders} /> : <EmptyState icon={ShoppingBag} title="No orders yet" text="Orders from the last 30 days will show here." />}</div></Card>
    </div>
    <div className="ad-grid-2">
      <Card><CardHead title="Recent orders" actions={can('orders.view') && <Button as={Link} to="/admin/orders" variant="ghost" size="sm">View all</Button>} />
        <DataTable rows={d.recent} columns={[
          { key: 'orderNumber', label: 'Order', primary: true, render: r => <Link to={`/admin/orders/${r._id}`}><b className="num">{r.orderNumber}</b><div className="muted" style={{ fontSize: 12.5 }}>{r.customer?.name} · {timeAgo(r.createdAt)}</div></Link> },
          { key: 'total', label: 'Total', right: true, render: r => <b className="num">{money(r.total)}</b> },
          { key: 'paymentStatus', label: 'Payment', render: r => <StatusBadge status={r.paymentStatus} /> }]}
          empty={<EmptyState icon={ShoppingBag} title="No orders yet" text="New orders will appear here as they come in." />} /></Card>
      <Card><CardHead title="Top products" sub="By revenue, last 30 days" />
        {d.topProducts.length ? <ul className="ad-rank">{d.topProducts.map((p, i) => <li key={p.name}><span className="ad-rank-n">{i + 1}</span><div style={{ flex: 1, minWidth: 0 }}><b className="truncate" style={{ display: 'block' }}>{p.name}</b><div className="progress" style={{ marginTop: 6 }}><i style={{ width: `${(p.revenue / d.topProducts[0].revenue) * 100}%` }} /></div></div><div className="right"><b className="num">{money(p.revenue)}</b><small className="muted num" style={{ display: 'block' }}>{p.quantity} sold</small></div></li>)}</ul> : <EmptyState icon={Tag} title="No sales yet" text="Best sellers show up after the first paid order." />}</Card>
    </div>
    <div className="ad-grid-2">
      <Card><CardHead title="Low stock" sub="Products with 10 or fewer left" />
        {d.lowStock.length ? <ul className="ad-list">{d.lowStock.map(p => <li key={p._id}><Link to={`/admin/products/${p._id}`} className="row">{p.image ? <img className="ad-thumb" src={mediaUrl(p.image)} alt="" /> : <span className="ad-thumb ph"><Package size={16} /></span>}<b style={{ flex: 1 }} className="truncate">{p.name}</b><Badge tone={p.stock <= 0 ? 'danger' : 'warning'}>{p.stock} left</Badge></Link></li>)}</ul> : <EmptyState icon={CheckCircle2} title="Stock looks healthy" text="Nothing is running low." />}</Card>
      <Card><CardHead title="Recent activity" />
        {d.activity?.length ? <ul className="ad-list">{d.activity.map(a => <li key={a._id}><div><b style={{ fontSize: 14 }}>{a.summary || a.action}</b><div className="muted" style={{ fontSize: 12.5 }}>{a.actorName} · {timeAgo(a.createdAt)}</div></div></li>)}</ul> : <EmptyState icon={Clock} title="No activity to show" text={can('logs.view') ? 'Admin actions will be listed here.' : 'You do not have access to activity logs.'} />}</Card>
    </div>
  </>;
}
