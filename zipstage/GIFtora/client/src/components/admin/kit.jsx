import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Save, RotateCcw, Eye, EyeOff } from 'lucide-react';
import api, { errMsg } from '../../lib/api';
import { Button, Input, useToast, Skeleton, ErrorState } from '../ui';
import { Sparkline } from '../charts';
import { useApp } from '../../context/AppContext';

export const MASK = '********';

export function PageHeader({ title, sub, actions, back }) {
  if (!title) return null;
  return <div className="ad-head"><div style={{ minWidth: 0 }}>{back}<h1>{title}</h1>{sub && <p>{sub}</p>}</div>{actions && <div className="ad-head-actions">{actions}</div>}</div>;
}

export function StatTile({ label, value, icon: Icon, spark, tone = 'violet', sub, to }) {
  const body = <><div className="ad-tile-top"><span className={`ad-tile-ico ${tone}`}><Icon size={19} /></span>{spark && <Sparkline values={spark} color={tone === 'orange' ? '#FF873B' : '#7045E8'} />}</div><div className="ad-tile-val num">{value}</div><div className="ad-tile-label">{label}{sub && <span> · {sub}</span>}</div></>;
  return to ? <a className="ad-tile card clickable" href={to}>{body}</a> : <div className="ad-tile card">{body}</div>;
}

export function CopyButton({ text, label = 'Copy' }) {
  const [ok, setOk] = useState(false); const toast = useToast();
  return <Button variant="soft" size="sm" icon={ok ? Check : Copy} onClick={async () => { try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1500); } catch { toast.error('Copy failed. Select the text and copy it manually.'); } }}>{ok ? 'Copied' : label}</Button>;
}

export function Segmented({ options, value, onChange }) {
  return <div className="tabs" role="radiogroup">{options.map(o => <button type="button" key={o.value} role="radio" aria-checked={value === o.value} className={`tab ${value === o.value ? 'active' : ''}`} onClick={() => onChange(o.value)}>{o.label}</button>)}</div>;
}

export function Chips({ options, value, onChange }) {
  return <div className="scroll-x ad-chips">{options.map(o => <button type="button" key={o.value} className={`chip ${value === o.value ? 'active' : ''}`} onClick={() => onChange(o.value)}>{o.label}</button>)}</div>;
}

/** Password-style input for credentials. A masked value means "keep the stored secret". */
export function SecretInput({ value, onChange, label, hint, placeholder }) {
  const [show, setShow] = useState(false); const masked = value === MASK;
  return <Input label={label} hint={masked ? 'A value is saved. Type a new one to replace it.' : hint} type={show && !masked ? 'text' : 'password'} value={value || ''} placeholder={placeholder} autoComplete="off" spellCheck={false}
    onFocus={e => masked && e.target.select()} onChange={e => onChange(e.target.value)} />;
}

/** Paginated list loader with filters. set() resets to page 1 unless page is the only change. */
export function useList(path, initial = {}) {
  const [params, setParams] = useState({ page: 1, limit: 20, ...initial });
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const key = JSON.stringify(params);
  const load = useCallback(() => {
    let live = true; setState(s => ({ ...s, loading: true, error: '' }));
    const clean = Object.fromEntries(Object.entries(JSON.parse(key)).filter(([, v]) => v !== '' && v !== undefined && v !== null));
    api.get(path, { params: clean }).then(r => live && setState({ data: r.data, loading: false, error: '' })).catch(e => live && setState(s => ({ ...s, loading: false, error: errMsg(e, 'Could not load this list') })));
    return () => { live = false; };
  }, [path, key]);
  useEffect(() => load(), [load]);
  const set = useCallback(patch => setParams(p => ({ ...p, page: 'page' in patch ? patch.page : 1, ...patch })), []);
  const d = state.data;
  return { ...state, items: d?.items || [], params, set, reload: load, pagination: d ? { page: d.page, pages: d.pages, total: d.total, limit: d.limit, onPage: page => set({ page }) } : null };
}

/** Load a settings group, track edits, save. */
export function useSettings(group) {
  const [orig, setOrig] = useState(null); const [v, setV] = useState(null); const [meta, setMeta] = useState({});
  const [error, setError] = useState(''); const [saving, setSaving] = useState(false); const toast = useToast(); const { refreshStore } = useApp();
  const load = useCallback(() => { setError(''); api.get(`/admin/settings/${group}`).then(r => { setOrig(r.data.values); setV(r.data.values); setMeta(r.data.meta || {}); }).catch(e => setError(errMsg(e, 'Could not load settings'))); }, [group]);
  useEffect(() => { load(); }, [load]);
  const set = useCallback((path, val) => setV(cur => { const n = structuredClone(cur); const ks = path.split('.'); let c = n; ks.slice(0, -1).forEach(k => (c = c[k] ??= {})); c[ks.at(-1)] = val; return n; }), []);
  const get = (path, d = '') => path.split('.').reduce((a, k) => a?.[k], v) ?? d;
  const dirty = useMemo(() => !!v && JSON.stringify(v) !== JSON.stringify(orig), [v, orig]);
  const save = async (extra) => {
    setSaving(true);
    try { const { data } = await api.put(`/admin/settings/${group}`, extra ? { ...v, ...extra } : v); setOrig(data.values); setV(data.values); setMeta(data.meta || {}); toast.success('Settings saved'); refreshStore?.(); return data; }
    catch (e) { toast.error(errMsg(e)); return null; } finally { setSaving(false); }
  };
  return { v, set, get, meta, dirty, save, saving, error, loading: !v && !error, reset: () => setV(orig), reload: load };
}

export function SaveBar({ dirty, saving, onSave, onReset, label = 'Save changes' }) {
  return <div className={`ad-savebar ${dirty ? 'on' : ''}`} role="region" aria-label="Save changes"><span className="ad-savebar-msg">{dirty ? 'You have unsaved changes' : 'All changes saved'}</span><span className="spacer" />
    <Button variant="ghost" size="sm" icon={RotateCcw} onClick={onReset} disabled={!dirty || saving}>Discard</Button><Button icon={Save} onClick={onSave} loading={saving} disabled={!dirty}>{label}</Button></div>;
}

export function SettingsShell({ s, title, sub, children, actions }) {
  if (s.error) return <><PageHeader title={title} sub={sub} /><div className="card"><ErrorState text={s.error} onRetry={s.reload} /></div></>;
  if (s.loading) return <><PageHeader title={title} sub={sub} /><div className="stack"><Skeleton h={160} r={20} /><Skeleton h={260} r={20} /></div></>;
  return <><PageHeader title={title} sub={sub} actions={actions} /><div className="ad-settings stack" style={{ gap: 20 }}>{children}</div><SaveBar dirty={s.dirty} saving={s.saving} onSave={() => s.save()} onReset={s.reset} /></>;
}

export function Section({ title, sub, children, aside }) {
  return <section className="card ad-section"><div className="ad-section-head"><div><h3>{title}</h3>{sub && <p>{sub}</p>}</div>{aside}</div><div className="ad-section-body">{children}</div></section>;
}

export const Notice = ({ tone = 'info', icon: Icon, children }) => <div className={`ad-notice ${tone}`}>{Icon && <Icon size={18} />}<div>{children}</div></div>;

export const toDateInput = d => d ? new Date(d).toISOString().slice(0, 10) : '';
