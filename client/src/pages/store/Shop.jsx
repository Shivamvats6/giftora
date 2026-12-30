import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, SearchX } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import api from '../../lib/api';
import { Button, Drawer, EmptyState, ErrorState, Input, Pagination, Select, Switch } from '../../components/ui';
import { ProductGrid } from '../../components/store/ProductCard';
import { useFetch, usePageTitle } from '../../components/store/hooks';
import { PageHead } from '../../components/store/Section';
import { TYPE_LABEL } from '../../lib/format';

const PRESET_TITLE = { 'gift-card': ['Gift cards', 'Digital gift cards from brands they love.'], 'prepaid-card': ['Prepaid cards', 'Reloadable cards for rewards, expenses and gifting.'], 'travel-card': ['Travel & experiences', 'Trips, stays and experiences to give.'], benefit: ['Employee benefits', 'Rewards and benefit cards for your team.'] };
const SORTS = [['featured', 'Recommended'], ['newest', 'Newest'], ['popular', 'Most popular'], ['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low'], ['discount', 'Biggest discount']];

function Filters({ sp, set, preset, categories, brands, lockedCategory }) {
  const [min, setMin] = useState(sp.get('minPrice') || ''); const [max, setMax] = useState(sp.get('maxPrice') || '');
  useEffect(() => { setMin(sp.get('minPrice') || ''); setMax(sp.get('maxPrice') || ''); }, [sp]);
  return <div className="st-filters">
    {!lockedCategory && <fieldset><legend>Category</legend>{[['', 'All categories'], ...categories.map(c => [c.name, c.name])].map(([v, l]) => <label key={v} className="st-radio"><input type="radio" name="cat" checked={(sp.get('category') || '') === v} onChange={() => set({ category: v })} /><span>{l}</span></label>)}</fieldset>}
    {!preset && <fieldset><legend>Type</legend>{[['', 'All types'], ...Object.entries(TYPE_LABEL)].map(([v, l]) => <label key={v} className="st-radio"><input type="radio" name="type" checked={(sp.get('type') || '') === v} onChange={() => set({ type: v })} /><span>{l}</span></label>)}</fieldset>}
    {brands.length > 0 && <fieldset><legend>Brand</legend>{[['', 'All brands'], ...brands.map(b => [b.name, b.name])].map(([v, l]) => <label key={v} className="st-radio"><input type="radio" name="brand" checked={(sp.get('brand') || '') === v} onChange={() => set({ brand: v })} /><span>{l}</span></label>)}</fieldset>}
    <fieldset><legend>Price (₹)</legend><div className="row" style={{ gap: 8 }}><Input className="input-sm" type="number" inputMode="numeric" min="0" placeholder="Min" aria-label="Minimum price" value={min} onChange={e => setMin(e.target.value)} onBlur={() => set({ minPrice: min })} /><span className="muted">to</span><Input className="input-sm" type="number" inputMode="numeric" min="0" placeholder="Max" aria-label="Maximum price" value={max} onChange={e => setMax(e.target.value)} onBlur={() => set({ maxPrice: max })} /></div></fieldset>
    <Switch checked={sp.get('offer') === 'true'} onChange={v => set({ offer: v ? 'true' : '' })} label="Only discounted" />
  </div>;
}

export default function Shop({ preset, search }) {
  const { slug } = useParams(); const [sp, setSp] = useSearchParams(); const { store } = useApp();
  const [drawer, setDrawer] = useState(false);
  const cat = slug ? store.categories.find(c => c.slug === slug) : null;
  const q = search ? sp.get('q') || '' : '';
  const set = patch => { const n = new URLSearchParams(sp); Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); n.delete('page'); setSp(n, { replace: true }); };
  const params = useMemo(() => ({ search: q || undefined, category: slug ? (cat?.slug || slug) : sp.get('category') || undefined, brand: sp.get('brand') || undefined, type: preset || sp.get('type') || undefined, minPrice: sp.get('minPrice') || undefined, maxPrice: sp.get('maxPrice') || undefined, offer: sp.get('offer') || undefined, sort: sp.get('sort') || 'featured', page: sp.get('page') || 1, limit: 12 }), [sp, q, slug, preset, cat]);
  const { data, loading, error, reload } = useFetch(() => api.get('/products', { params }).then(r => r.data), [JSON.stringify(params)]);
  const [title, sub] = search ? [q ? `Results for “${q}”` : 'Search', ''] : cat ? [cat.name, cat.description] : PRESET_TITLE[preset] || ['All gifts', 'Browse every gift card, prepaid card and experience.'];
  usePageTitle(search ? title : cat ? (cat.seoTitle || `${cat.name} gift cards and vouchers`) : title, { description: cat ? (cat.seoDescription || cat.description) : (sub || undefined), noindex: !!search, image: cat?.image });
  const active = ['category', 'brand', 'type', 'minPrice', 'maxPrice', 'offer'].filter(k => sp.get(k) && !(k === 'type' && preset));
  const clear = () => { const n = new URLSearchParams(); if (q) n.set('q', q); setSp(n); };
  const filters = <Filters sp={sp} set={set} preset={preset} categories={store.categories} brands={store.brands} lockedCategory={!!slug} />;
  return <>
    <PageHead title={title} subtitle={sub} />
    <div className="container st-shop">
      <aside className="st-side" aria-label="Filters"><h3>Filters</h3>{filters}</aside>
      <div>
        <div className="st-toolbar">
          <Button variant="outline" size="sm" icon={SlidersHorizontal} className="st-filter-btn" onClick={() => setDrawer(true)}>Filters{active.length ? ` (${active.length})` : ''}</Button>
          <span className="muted st-count">{data ? `${data.total} ${data.total === 1 ? 'result' : 'results'}` : ''}</span><div className="spacer" />
          <Select className="input-sm" aria-label="Sort" value={params.sort} onChange={e => set({ sort: e.target.value })} options={SORTS.map(([value, label]) => ({ value, label }))} style={{ width: 'auto', minWidth: 170 }} />
        </div>
        {active.length > 0 && <div className="st-active">{active.map(k => <button key={k} className="chip active" onClick={() => set({ [k]: '' })}>{k === 'offer' ? 'Discounted' : k === 'minPrice' ? `Min ₹${sp.get(k)}` : k === 'maxPrice' ? `Max ₹${sp.get(k)}` : TYPE_LABEL[sp.get(k)] || sp.get(k)}<X size={14} /></button>)}<button className="btn btn-ghost btn-sm" onClick={clear}>Clear all</button></div>}
        {error ? <ErrorState text={error} onRetry={reload} /> : !loading && !data?.items.length ? <EmptyState icon={SearchX} title="No gifts match" text={q ? 'Try a different spelling or fewer words.' : 'Try removing a filter.'} action={active.length ? <Button onClick={clear}>Clear filters</Button> : null} /> :
          <><ProductGrid products={data?.items || []} loading={loading} n={6} />{data && <div className="card" style={{ marginTop: 20 }}><Pagination page={data.page} pages={data.pages} total={data.total} limit={data.limit} onPage={p => { const n = new URLSearchParams(sp); n.set('page', p); setSp(n); window.scrollTo({ top: 0, behavior: 'smooth' }); }} /></div>}</>}
      </div>
    </div>
    <Drawer open={drawer} onClose={() => setDrawer(false)} side="right"><div className="st-drawer"><div className="row"><h3 style={{ margin: 0, flex: 1 }}>Filters</h3><Button variant="ghost" size="sm" icon={X} aria-label="Close filters" onClick={() => setDrawer(false)} /></div>{filters}<div className="st-drawer-foot"><Button variant="outline" onClick={() => { clear(); setDrawer(false); }}>Clear</Button><Button onClick={() => setDrawer(false)}>Show results</Button></div></div></Drawer>
  </>;
}
