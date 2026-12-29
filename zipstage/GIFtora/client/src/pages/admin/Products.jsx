import { Link, useNavigate } from 'react-router-dom';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import api, { errMsg, mediaUrl } from '../../lib/api';
import { Badge, Button, DataTable, EmptyState, SearchInput, Select, Switch, useConfirm, useToast } from '../../components/ui';
import { PageHeader, useList } from '../../components/admin/kit';
import { money, TYPE_LABEL } from '../../lib/format';

export default function Products() {
  const list = useList('/admin/products'); const nav = useNavigate(); const toast = useToast(); const confirm = useConfirm();
  const toggle = async (p, key) => { try { await api.put(`/admin/products/${p._id}`, { [key]: !p[key] }); list.reload(); } catch (e) { toast.error(errMsg(e)); } };
  const del = async p => { if (!(await confirm({ title: 'Delete this product?', message: `“${p.name}” will be removed permanently. Past orders keep their own copy of the details.`, confirmText: 'Delete', danger: true }))) return; try { await api.delete(`/admin/products/${p._id}`); toast.success('Product deleted'); list.reload(); } catch (e) { toast.error(errMsg(e)); } };
  const cols = [
    { key: 'name', label: 'Product', primary: true, render: p => <div className="row"><span className="ad-thumb">{p.image ? <img src={mediaUrl(p.image)} alt="" loading="lazy" /> : null}</span><div style={{ minWidth: 0 }}><b>{p.name}</b><div className="muted" style={{ fontSize: 12.5 }}>{p.brandName || 'No brand'} · {p.categoryName || 'No category'}</div></div></div> },
    { key: 'type', label: 'Type', render: p => <Badge tone="neutral" plain>{TYPE_LABEL[p.type] || p.type}</Badge> },
    { key: 'price', label: 'Price', render: p => <span className="num">{p.variants?.length ? `From ${money(Math.min(...p.variants.map(v => v.value)))}` : p.denominations?.length ? `From ${money(Math.min(...p.denominations))}` : money(p.price)}{p.discount ? <span className="muted"> · {p.discount}% off</span> : ''}</span> },
    { key: 'stock', label: 'Stock', render: p => <span className="num">{p.stock}</span> },
    { key: 'featured', label: 'Featured', stop: true, render: p => <Switch checked={!!p.featured} onChange={() => toggle(p, 'featured')} /> },
    { key: 'active', label: 'Active', stop: true, render: p => <Switch checked={!!p.active} onChange={() => toggle(p, 'active')} /> },
    { key: '_a', label: '', right: true, stop: true, hideLabel: true, width: 96, render: p => <div className="row" style={{ gap: 4, justifyContent: 'flex-end' }}><Button variant="ghost" size="sm" icon={Pencil} aria-label="Edit" onClick={() => nav(`/admin/products/${p._id}`)} /><Button variant="ghost" size="sm" icon={Trash2} aria-label="Delete" onClick={() => del(p)} /></div> },
  ];
  return <>
    <PageHeader title="Products" sub="Gift cards, prepaid cards, experiences and benefits." actions={<Button as={Link} to="/admin/products/new" icon={Plus}>Add product</Button>} />
    <div className="ad-toolbar"><SearchInput value={list.params.search || ''} onChange={v => list.set({ search: v })} placeholder="Search products, brands, tags" />
      <Select aria-label="Type" value={list.params.type || ''} onChange={e => list.set({ type: e.target.value })} placeholder="All types" options={Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label }))} />
      <Select aria-label="Status" value={list.params.active ?? ''} onChange={e => list.set({ active: e.target.value })} placeholder="Any status" options={[{ value: 'true', label: 'Active' }, { value: 'false', label: 'Hidden' }]} /></div>
    <div className="card"><DataTable columns={cols} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onRowClick={p => nav(`/admin/products/${p._id}`)}
      empty={<EmptyState title="No products found" text="Add your first product or change the filters." action={<Button as={Link} to="/admin/products/new" icon={Plus}>Add product</Button>} />} /></div>
  </>;
}
