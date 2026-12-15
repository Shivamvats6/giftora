import { useState } from 'react';
import { Download } from 'lucide-react';
import api, { download, errMsg } from '../../lib/api';
import { Badge, Button, DataTable, Drawer, Loader, SearchInput, Select, Switch, useToast } from '../../components/ui';
import { PageHeader, useList } from '../../components/admin/kit';
import { dateFmt, initials, money } from '../../lib/format';
import { useApp } from '../../context/AppContext';

export default function Customers() {
  const list = useList('/admin/customers'); const { can } = useApp(); const toast = useToast(); const [sel, setSel] = useState(null);
  const open = async c => { setSel({ ...c, loading: true }); try { const { data } = await api.get(`/admin/customers/${c._id}`); setSel(data); } catch (e) { toast.error(errMsg(e)); setSel(null); } };
  const patch = async (c, body) => { try { const { data } = await api.patch(`/admin/customers/${c._id}`, body); setSel(s => s && { ...s, ...data }); list.reload(); toast.success('Customer updated'); } catch (e) { toast.error(errMsg(e)); } };
  const cols = [
    { key: 'name', label: 'Customer', primary: true, render: c => <div className="row"><span className="avatar">{initials(c.name)}</span><div><b>{c.name}</b><div className="muted" style={{ fontSize: 12.5 }}>{c.email}</div></div></div> },
    { key: 'phone', label: 'Phone', render: c => c.phone || '—' },
    { key: 'v', label: 'Verified', render: c => <div className="row" style={{ gap: 6 }}><Badge tone={c.emailVerified ? 'success' : 'neutral'} plain>Email</Badge><Badge tone={c.phoneVerified ? 'success' : 'neutral'} plain>Phone</Badge></div> },
    { key: 'orders', label: 'Paid orders', render: c => <span className="num">{c.orders}</span> },
    { key: 'spent', label: 'Spent', render: c => <span className="num">{money(c.spent)}</span> },
    { key: 'createdAt', label: 'Joined', render: c => dateFmt(c.createdAt) },
    { key: 'isActive', label: 'Status', render: c => <Badge tone={c.isActive === false ? 'danger' : 'success'}>{c.isActive === false ? 'Disabled' : 'Active'}</Badge> }];
  return <>
    <PageHeader title="Customers" sub="People who registered on your store." actions={<Button variant="outline" icon={Download} onClick={() => download('/admin/customers/export', list.params, 'customers.csv').catch(e => toast.error(errMsg(e)))}>Export CSV</Button>} />
    <div className="ad-toolbar"><SearchInput value={list.params.search || ''} onChange={v => list.set({ search: v })} placeholder="Search name, email or phone" /><Select aria-label="Status" value={list.params.status || ''} onChange={e => list.set({ status: e.target.value })} placeholder="All customers" options={[{ value: 'active', label: 'Active' }, { value: 'disabled', label: 'Disabled' }]} /></div>
    <div className="card"><DataTable columns={cols} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onRowClick={open} /></div>
    <Drawer open={!!sel} onClose={() => setSel(null)} side="right">{sel && (sel.loading ? <Loader /> : <div className="stack" style={{ padding: 22 }}>
      <div className="row"><span className="avatar lg">{initials(sel.name)}</span><div><h3 style={{ margin: 0 }}>{sel.name}</h3><div className="muted">{sel.email}</div><div className="muted">{sel.phone || 'No phone'}</div></div></div>
      <div className="muted" style={{ fontSize: 13 }}>Joined {dateFmt(sel.createdAt, true)}</div>
      {can('customers.manage') && <div className="card card-pad stack"><Switch checked={sel.isActive !== false} onChange={v => patch(sel, { isActive: v })} label="Account active" hint="Disabled customers cannot sign in." /><Switch checked={!!sel.emailVerified} onChange={v => patch(sel, { emailVerified: v })} label="Email verified" /><Switch checked={!!sel.phoneVerified} onChange={v => patch(sel, { phoneVerified: v })} label="Phone verified" /></div>}
      <h4 style={{ margin: 0 }}>Recent orders</h4>{sel.ordersList?.length ? sel.ordersList.map(o => <a key={o._id} className="ad-order-link" href={`/admin/orders/${o._id}`}><b>{o.orderNumber}</b><span className="num">{money(o.total)}</span><Badge status={o.orderStatus} /></a>) : <p className="muted" style={{ margin: 0 }}>No orders yet.</p>}
    </div>)}</Drawer>
  </>;
}
