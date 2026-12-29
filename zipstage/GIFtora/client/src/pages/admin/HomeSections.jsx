import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api, { errMsg } from '../../lib/api';
import { Badge, Button, Drawer, ErrorState, Input, Select, Skeleton, Switch, Textarea, useToast } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/admin/kit';

const TYPE_HELP = { why: 'Benefit cards with an icon, title and text.', testimonials: 'Customer quotes.', hero: 'Banners are managed in Banners.' };
const ICONS = ['zap', 'shield', 'gift', 'headset', 'star', 'heart', 'truck', 'lock'];

export default function HomeSections() {
  const { refreshStore } = useApp(); const [items, setItems] = useState(null); const [err, setErr] = useState(''); const [sel, setSel] = useState(null); const [busy, setBusy] = useState(false); const toast = useToast();
  const load = () => api.get('/admin/home-sections', { params: { limit: 100 } }).then(r => setItems(r.data.items)).catch(e => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);
  const save = async e => { e?.preventDefault(); setBusy(true); try { const { _id, key, type, createdAt, updatedAt, __v, ...body } = sel; await api.put(`/admin/home-sections/${_id}`, { ...body, limit: Number(body.limit) || 8, sort: Number(body.sort) || 0 }); toast.success('Section saved'); setSel(null); load(); refreshStore?.(); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); } };
  const toggle = async s => { try { await api.put(`/admin/home-sections/${s._id}`, { visible: !s.visible }); load(); } catch (x) { toast.error(errMsg(x)); } };
  const move = async (s, dir) => { const i = items.findIndex(x => x._id === s._id), o = items[i + dir]; if (!o) return; try { await Promise.all([api.put(`/admin/home-sections/${s._id}`, { sort: o.sort }), api.put(`/admin/home-sections/${o._id}`, { sort: s.sort })]); load(); } catch (x) { toast.error(errMsg(x)); } };
  if (err) return <ErrorState text={err} onRetry={load} />;
  if (!items) return <Skeleton h={300} r={20} />;
  const set = (k, v) => setSel(s => ({ ...s, [k]: v })); const list = sel?.items || []; const setItem = (i, k, v) => set('items', list.map((x, j) => j === i ? { ...x, [k]: v } : x));
  return <><PageHeader title="Homepage sections" sub="Change the headings, order and visibility of each block on your homepage." />
    <div className="card"><ul className="ad-list">{items.map((s, i) => <li key={s._id} className="ad-sec-row"><div style={{ flex: 1, minWidth: 0 }}><b>{s.title || s.key}</b><div className="muted" style={{ fontSize: 12.5 }}>{s.eyebrow ? `${s.eyebrow} · ` : ''}{s.type}</div></div>
      <div className="row" style={{ gap: 4 }}><Button variant="ghost" size="sm" disabled={!i} onClick={() => move(s, -1)} aria-label="Move up">↑</Button><Button variant="ghost" size="sm" disabled={i === items.length - 1} onClick={() => move(s, 1)} aria-label="Move down">↓</Button></div>
      <Switch checked={s.visible} onChange={() => toggle(s)} label={<span className="sr-only">Visible</span>} /><Button variant="outline" size="sm" onClick={() => setSel({ ...s })}>Edit</Button></li>)}</ul></div>
    <Drawer open={!!sel} onClose={() => setSel(null)} side="right">{sel && <form onSubmit={save} className="stack" style={{ padding: 22 }}>
      <h3 style={{ margin: 0 }}>Edit section</h3>{TYPE_HELP[sel.type] && <p className="muted" style={{ margin: 0 }}>{TYPE_HELP[sel.type]}</p>}
      <Input label="Small heading above title" value={sel.eyebrow || ''} onChange={e => set('eyebrow', e.target.value)} /><Input label="Title" value={sel.title || ''} onChange={e => set('title', e.target.value)} /><Textarea label="Subtitle" rows={2} value={sel.subtitle || ''} onChange={e => set('subtitle', e.target.value)} />
      <div className="form-grid cols-2"><Input label="Button text" value={sel.ctaText || ''} onChange={e => set('ctaText', e.target.value)} /><Input label="Button link" value={sel.ctaLink || ''} onChange={e => set('ctaLink', e.target.value)} placeholder="/shop" /></div>
      {!['why', 'testimonials'].includes(sel.type) && <Input label="Items to show" type="number" min="1" max="24" value={sel.limit ?? 8} onChange={e => set('limit', e.target.value)} />}
      <Switch checked={sel.visible} onChange={v => set('visible', v)} label="Visible on homepage" />
      {['why', 'testimonials'].includes(sel.type) && <div className="stack"><div className="row"><b style={{ flex: 1 }}>{sel.type === 'why' ? 'Benefits' : 'Testimonials'}</b>{list.length < 12 && <Button type="button" size="sm" variant="soft" icon={Plus} onClick={() => set('items', [...list, sel.type === 'why' ? { icon: 'gift', title: '', text: '' } : { name: '', role: '', text: '', rating: 5 }])}>Add</Button>}</div>
        {list.map((it, i) => <div key={i} className="card card-pad stack">{sel.type === 'why' ? <><Select aria-label="Icon" value={it.icon || 'gift'} onChange={e => setItem(i, 'icon', e.target.value)} options={ICONS} /><Input aria-label="Title" placeholder="Title" value={it.title || ''} onChange={e => setItem(i, 'title', e.target.value)} /><Textarea aria-label="Text" rows={2} placeholder="Text" value={it.text || ''} onChange={e => setItem(i, 'text', e.target.value)} /></> : <><div className="form-grid cols-2"><Input aria-label="Name" placeholder="Name" value={it.name || ''} onChange={e => setItem(i, 'name', e.target.value)} /><Input aria-label="Role" placeholder="Role or city" value={it.role || ''} onChange={e => setItem(i, 'role', e.target.value)} /></div><Textarea aria-label="Quote" rows={3} placeholder="What they said" value={it.text || ''} onChange={e => setItem(i, 'text', e.target.value)} /><Select aria-label="Rating" value={it.rating || 5} onChange={e => setItem(i, 'rating', Number(e.target.value))} options={[5, 4, 3].map(n => ({ value: n, label: `${n} stars` }))} /></>}
          <div><Button type="button" variant="ghost" size="sm" icon={Trash2} onClick={() => set('items', list.filter((_, j) => j !== i))}>Remove</Button></div></div>)}</div>}
      <div className="row"><Button type="submit" loading={busy}>Save section</Button><Button type="button" variant="ghost" onClick={() => setSel(null)}>Cancel</Button></div></form>}</Drawer></>;
}
