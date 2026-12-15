import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react';
import api, { errMsg, mediaUrl } from '../../lib/api';
import { Button, ErrorState, ImageUpload, Input, Select, Skeleton, Switch, Tabs, Textarea, useToast } from '../../components/ui';
import { PageHeader } from '../../components/admin/kit';
import { useApp } from '../../context/AppContext';
import { TYPE_LABEL } from '../../lib/format';

const BLANK = { name: '', type: 'gift-card', brand: '', category: '', description: '', shortDescription: '', howToRedeem: '', image: '', images: [], denominations: '', variants: [], price: 0, discount: 0, stock: 100, featured: false, popular: false, trending: false, offer: false, active: true, validity: '', terms: '', delivery: 'Digital delivery', tags: '', seoTitle: '', seoDescription: '' };

export default function ProductForm() {
  const { id } = useParams(); const { refreshStore } = useApp(); const nav = useNavigate(); const toast = useToast();
  const [f, setF] = useState(id ? null : BLANK); const [err, setErr] = useState(''); const [tab, setTab] = useState('details'); const [saving, setSaving] = useState(false);
  const [cats, setCats] = useState([]); const [brands, setBrands] = useState([]);
  useEffect(() => { api.get('/admin/categories', { params: { limit: 100 } }).then(r => setCats(r.data.items)).catch(() => {}); api.get('/admin/brands', { params: { limit: 100 } }).then(r => setBrands(r.data.items)).catch(() => {}); }, []);
  useEffect(() => { if (!id) return; api.get(`/admin/products/${id}`).then(r => setF({ ...BLANK, ...r.data, brand: r.data.brand || '', category: r.data.category || '', denominations: (r.data.denominations || []).join(', '), tags: (r.data.tags || []).join(', '), images: r.data.images || [], variants: r.data.variants || [] })).catch(e => setErr(errMsg(e))); }, [id]);
  if (err) return <ErrorState text={err} onRetry={() => location.reload()} />;
  if (!f) return <Skeleton h={420} r={20} />;
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const setVar = (i, k, v) => set('variants', f.variants.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const save = async e => {
    e.preventDefault(); if (!f.name.trim()) { setTab('details'); return toast.error('Enter a product name'); }
    setSaving(true);
    try {
      const b = brands.find(x => x._id === f.brand), c = cats.find(x => x._id === f.category);
      const body = { ...f, brand: f.brand || null, category: f.category || null, brandName: b?.name || '', categoryName: c?.name || '', price: Number(f.price) || 0, discount: Number(f.discount) || 0, stock: Number(f.stock) || 0, variants: f.variants.map(v => ({ ...v, value: Number(v.value), stock: v.stock === '' ? -1 : Number(v.stock) })) };
      delete body._id; delete body.createdAt; delete body.updatedAt; delete body.__v; delete body.slug; delete body.sold;
      if (id) await api.put(`/admin/products/${id}`, body); else await api.post('/admin/products', body);
      toast.success(id ? 'Product updated' : 'Product created'); refreshStore?.(); nav('/admin/products');
    } catch (x) { toast.error(errMsg(x)); } finally { setSaving(false); }
  };
  return <form onSubmit={save}>
    <PageHeader back={<Link to="/admin/products" className="ad-back"><ArrowLeft size={16} /> Products</Link>} title={id ? 'Edit product' : 'New product'} actions={<Button type="submit" icon={Save} loading={saving}>{id ? 'Save changes' : 'Create product'}</Button>} />
    <Tabs value={tab} onChange={setTab} tabs={[{ value: 'details', label: 'Details' }, { value: 'variants', label: 'Variants', count: f.variants.length }, { value: 'images', label: 'Images' }, { value: 'seo', label: 'SEO' }]} />
    <div className="stack" style={{ marginTop: 18 }}>
      {tab === 'details' && <>
        <section className="card ad-section"><div className="ad-section-body">
          <Input label="Product name" required value={f.name} onChange={e => set('name', e.target.value)} />
          <div className="form-grid cols-3"><Select label="Type" value={f.type} onChange={e => set('type', e.target.value)} options={Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label }))} />
            <Select label="Brand" value={f.brand} onChange={e => set('brand', e.target.value)} placeholder="No brand" options={brands.map(b => ({ value: b._id, label: b.name }))} />
            <Select label="Category" value={f.category} onChange={e => set('category', e.target.value)} placeholder="No category" options={cats.map(c => ({ value: c._id, label: c.name }))} /></div>
          <Textarea label="Short description" rows={2} value={f.shortDescription} onChange={e => set('shortDescription', e.target.value)} hint="Shown on product cards." />
          <Textarea label="Description" rows={5} value={f.description} onChange={e => set('description', e.target.value)} />
          <Textarea label="How to redeem" rows={3} value={f.howToRedeem} onChange={e => set('howToRedeem', e.target.value)} />
          <Textarea label="Terms & conditions" rows={3} value={f.terms} onChange={e => set('terms', e.target.value)} />
        </div></section>
        <section className="card ad-section"><div className="ad-section-head"><div><h3>Pricing & stock</h3><p>Use variants for several values, or simple amounts below.</p></div></div><div className="ad-section-body">
          <div className="form-grid cols-3"><Input label="Amounts (₹)" value={f.denominations} onChange={e => set('denominations', e.target.value)} hint="Comma separated, e.g. 500, 1000, 2000" /><Input label="Fixed price (₹)" type="number" min="0" value={f.price} onChange={e => set('price', e.target.value)} hint="For products without amounts." /><Input label="Discount (%)" type="number" min="0" max="90" value={f.discount} onChange={e => set('discount', e.target.value)} /></div>
          <div className="form-grid cols-3"><Input label="Stock" type="number" value={f.stock} onChange={e => set('stock', e.target.value)} /><Input label="Validity" value={f.validity} onChange={e => set('validity', e.target.value)} placeholder="12 months" /><Input label="Delivery" value={f.delivery} onChange={e => set('delivery', e.target.value)} /></div>
          <Input label="Tags" value={f.tags} onChange={e => set('tags', e.target.value)} hint="Comma separated. Used by search." />
        </div></section>
        <section className="card ad-section"><div className="ad-section-head"><div><h3>Visibility</h3></div></div><div className="ad-section-body">
          <Switch checked={f.active} onChange={v => set('active', v)} label="Active" hint="Hidden products are not shown in the store." />
          <Switch checked={f.featured} onChange={v => set('featured', v)} label="Featured" /><Switch checked={f.popular} onChange={v => set('popular', v)} label="Popular / best seller" />
          <Switch checked={f.trending} onChange={v => set('trending', v)} label="Trending" /><Switch checked={f.offer} onChange={v => set('offer', v)} label="Special offer" /></div></section></>}
      {tab === 'variants' && <section className="card ad-section"><div className="ad-section-head"><div><h3>Variants</h3><p>Each variant is a purchasable value with its own stock. Stock −1 means unlimited.</p></div><Button type="button" variant="soft" size="sm" icon={Plus} onClick={() => set('variants', [...f.variants, { label: '', value: '', sku: '', stock: -1, active: true }])}>Add variant</Button></div>
        <div className="ad-section-body">{!f.variants.length && <p className="muted" style={{ margin: 0 }}>No variants. Customers will use the amounts from the Details tab.</p>}
          {f.variants.map((v, i) => <div key={v._id || i} className="ad-variant"><Input label="Label" value={v.label} onChange={e => setVar(i, 'label', e.target.value)} placeholder="₹500" /><Input label="Value (₹)" type="number" min="1" value={v.value} onChange={e => setVar(i, 'value', e.target.value)} /><Input label="SKU" value={v.sku} onChange={e => setVar(i, 'sku', e.target.value)} /><Input label="Stock" type="number" value={v.stock} onChange={e => setVar(i, 'stock', e.target.value)} />
            <div className="ad-variant-end"><Switch checked={v.active !== false} onChange={x => setVar(i, 'active', x)} label="Active" /><Button type="button" variant="ghost" size="sm" icon={Trash2} aria-label="Remove variant" onClick={() => set('variants', f.variants.filter((_, j) => j !== i))} /></div></div>)}</div></section>}
      {tab === 'images' && <section className="card ad-section"><div className="ad-section-body">
        <ImageUpload label="Main image" value={f.image} onChange={v => set('image', v)} hint="Square or 4:3 works best. Up to 5 MB." />
        <div className="field"><span className="label">Gallery</span><div className="ad-gallery">{f.images.map((u, i) => <div key={u + i} className="ad-gal"><img src={mediaUrl(u)} alt="" /><button type="button" aria-label="Remove image" onClick={() => set('images', f.images.filter((_, j) => j !== i))}><Trash2 size={14} /></button></div>)}</div>
          {f.images.length < 12 && <ImageUpload key={f.images.length} label="Add gallery image" value="" onChange={v => v && set('images', [...f.images, v])} />}</div></div></section>}
      {tab === 'seo' && <section className="card ad-section"><div className="ad-section-body"><Input label="SEO title" value={f.seoTitle} onChange={e => set('seoTitle', e.target.value)} hint="Leave empty to use the product name." /><Textarea label="SEO description" rows={3} value={f.seoDescription} onChange={e => set('seoDescription', e.target.value)} hint="Around 150 characters." /></div></section>}
    </div></form>;
}
