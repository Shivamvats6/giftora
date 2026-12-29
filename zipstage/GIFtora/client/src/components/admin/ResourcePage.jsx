import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api, { errMsg, mediaUrl } from '../../lib/api';
import { Button, Card, DataTable, EmptyState, ImageUpload, Input, Modal, Select, SearchInput, Switch, Textarea, useConfirm, useToast } from '../ui';
import { PageHeader, Chips, useList, toDateInput } from './kit';
import { useApp } from '../../context/AppContext';

/**
 * Generic admin CRUD page. cfg = { title, sub, path, noun, icon, columns(ctx), fields[], defaults, filters[], searchPlaceholder, sort }
 * fields: { key, label, type: text|textarea|number|switch|select|image|date, options, hint, span2, required }
 */
export default function ResourcePage({ cfg }) {
  const list = useList(`/admin/${cfg.path}`, cfg.initial || {});
  const [form, setForm] = useState(null); const [saving, setSaving] = useState(false);
  const toast = useToast(); const confirm = useConfirm(); const { refreshStore } = useApp();
  const open = row => setForm(row ? { ...cfg.defaults, ...row, _edit: true, ...Object.fromEntries(cfg.fields.filter(f => f.type === 'date').map(f => [f.key, toDateInput(row[f.key])])) } : { ...cfg.defaults });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const save = async e => {
    e?.preventDefault(); setSaving(true);
    try {
      const payload = {}; cfg.fields.forEach(f => { let v = form[f.key]; if (f.type === 'date') v = v || null; if (f.type === 'number') v = v === '' || v === null ? (form._edit ? null : undefined) : v === undefined ? undefined : Number(v); if (v !== undefined) payload[f.key] = v; });
      if (form._edit) await api.put(`/admin/${cfg.path}/${form._id}`, payload); else await api.post(`/admin/${cfg.path}`, payload);
      toast.success(`${cfg.noun} ${form._edit ? 'updated' : 'created'}`); setForm(null); list.reload(); refreshStore?.();
    } catch (x) { toast.error(errMsg(x)); } finally { setSaving(false); }
  };
  const del = async row => {
    if (!(await confirm({ title: `Delete this ${cfg.noun.toLowerCase()}?`, message: `“${row.name || row.title || row.code}” will be removed permanently.`, confirmText: 'Delete', danger: true }))) return;
    try { await api.delete(`/admin/${cfg.path}/${row._id}`); toast.success(`${cfg.noun} deleted`); list.reload(); refreshStore?.(); } catch (x) { toast.error(errMsg(x)); }
  };
  const toggle = async (row, key) => { try { await api.put(`/admin/${cfg.path}/${row._id}`, { [key]: !row[key] }); list.reload(); refreshStore?.(); } catch (x) { toast.error(errMsg(x)); } };
  const cols = [...cfg.columns({ toggle, mediaUrl }), { key: '_a', label: '', right: true, stop: true, width: 96, hideLabel: true, render: r => <div className="row" style={{ gap: 4, justifyContent: 'flex-end' }}><Button variant="ghost" size="sm" icon={Pencil} aria-label="Edit" onClick={() => open(r)} /><Button variant="ghost" size="sm" icon={Trash2} aria-label="Delete" onClick={() => del(r)} /></div> }];

  return <>
    <PageHeader title={cfg.title} sub={cfg.sub} actions={<Button icon={Plus} onClick={() => open()}>Add {cfg.noun.toLowerCase()}</Button>} />
    <Card>
      <div className="ad-toolbar"><SearchInput className="ad-search" value={list.params.search} onChange={v => list.set({ search: v })} placeholder={cfg.searchPlaceholder || 'Search…'} />
        {(cfg.filters || []).map(f => <Select key={f.key} className="input-sm" value={list.params[f.key] || ''} onChange={e => list.set({ [f.key]: e.target.value })} placeholder={f.label} options={f.options} aria-label={f.label} />)}</div>
      <DataTable columns={cols} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} onRowClick={open} pagination={list.pagination}
        empty={<EmptyState title={`No ${cfg.noun.toLowerCase()}s yet`} text={list.params.search ? 'Nothing matches your search.' : `Add your first ${cfg.noun.toLowerCase()} to get started.`} action={<Button icon={Plus} onClick={() => open()}>Add {cfg.noun.toLowerCase()}</Button>} />} />
    </Card>
    <Modal open={!!form} onClose={() => setForm(null)} title={form?._edit ? `Edit ${cfg.noun.toLowerCase()}` : `New ${cfg.noun.toLowerCase()}`} size="lg"
      footer={<><Button variant="outline" onClick={() => setForm(null)}>Cancel</Button><Button onClick={save} loading={saving}>{form?._edit ? 'Save changes' : `Create ${cfg.noun.toLowerCase()}`}</Button></>}>
      {form && <form onSubmit={save} className="form-grid cols-2">{cfg.fields.map(f => {
        const common = { label: f.label, hint: f.hint, required: f.required };
        const wrap = n => <div key={f.key} className={f.span2 || f.type === 'textarea' || f.type === 'image' ? 'span-2' : ''}>{n}</div>;
        if (f.type === 'switch') return wrap(<Switch checked={form[f.key]} onChange={v => set(f.key, v)} label={f.label} hint={f.hint} />);
        if (f.type === 'textarea') return wrap(<Textarea {...common} value={form[f.key] || ''} onChange={e => set(f.key, e.target.value)} />);
        if (f.type === 'select') return wrap(<Select {...common} options={f.options} value={form[f.key] ?? ''} onChange={e => set(f.key, e.target.value)} />);
        if (f.type === 'image') return wrap(<ImageUpload label={f.label} hint={f.hint} value={form[f.key]} onChange={v => set(f.key, v)} />);
        return wrap(<Input {...common} type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'} inputMode={f.type === 'number' ? 'decimal' : undefined} step={f.type === 'number' ? 'any' : undefined} value={form[f.key] ?? ''} onChange={e => set(f.key, e.target.value)} />);
      })}<button type="submit" className="sr-only">Save</button></form>}
    </Modal>
  </>;
}
