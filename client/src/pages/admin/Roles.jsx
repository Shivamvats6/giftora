import { useEffect, useState } from 'react';
import { Plus, Save, ShieldCheck, Trash2 } from 'lucide-react';
import api, { errMsg } from '../../lib/api';
import { Badge, Button, Checkbox, DataTable, ErrorState, Input, Modal, Select, Skeleton, Switch, Tabs, Textarea, useConfirm, useToast } from '../../components/ui';
import { PageHeader } from '../../components/admin/kit';
import { dateFmt } from '../../lib/format';

function RolesTab({ data, reload, setData }) {
  const toast = useToast(); const confirm = useConfirm(); const [sel, setSel] = useState(data.roles[0]?._id); const [perms, setPerms] = useState(null); const [form, setForm] = useState(null); const [busy, setBusy] = useState(false);
  const role = data.roles.find(r => r._id === sel);
  useEffect(() => { setPerms(role ? [...role.permissions] : null); }, [sel, data]); // eslint-disable-line
  const locked = role?.key === 'admin'; const dirty = role && perms && JSON.stringify([...perms].sort()) !== JSON.stringify([...role.permissions].sort());
  const toggle = k => setPerms(p => p.includes(k) ? p.filter(x => x !== k) : [...p, k]);
  const save = async () => { setBusy(true); try { await api.put(`/admin/roles/${role._id}`, { permissions: perms }); toast.success('Permissions saved'); reload(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  const create = async e => { e.preventDefault(); setBusy(true); try { const { data: r } = await api.post('/admin/roles', form); toast.success('Role created'); setForm(null); await reload(); setSel(r._id); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); } };
  const del = async () => { if (!(await confirm({ title: `Delete ${role.name}?`, message: 'Staff must be moved to another role first.', confirmText: 'Delete', danger: true }))) return; try { await api.delete(`/admin/roles/${role._id}`); toast.success('Role deleted'); await reload(); setSel(data.roles[0]._id); } catch (e) { toast.error(errMsg(e)); } };
  return <div className="ad-tpl">
    <div className="card ad-tpl-list" role="listbox" aria-label="Roles">{data.roles.map(r => <button key={r._id} role="option" aria-selected={r._id === sel} className={r._id === sel ? 'on' : ''} onClick={() => setSel(r._id)}><span>{r.name}</span><small>{r.staffCount}</small></button>)}<button onClick={() => setForm({ name: '', description: '', permissions: [] })}><span className="row" style={{ gap: 6 }}><Plus size={15} /> New role</span></button></div>
    {role && perms && <div className="card ad-section"><div className="ad-section-head"><div><h3>{role.name}</h3><p>{role.description || 'No description'}</p></div>{!role.system && <Button variant="ghost" size="sm" icon={Trash2} onClick={del}>Delete</Button>}</div>
      <div className="ad-section-body">{locked ? <p className="muted" style={{ margin: 0 }}><ShieldCheck size={16} style={{ verticalAlign: -3 }} /> Super Admin always has full access and cannot be edited.</p> : <>
        <div className="ad-perms">{data.permissions.map(p => <Checkbox key={p.key} checked={perms.includes(p.key)} onChange={() => toggle(p.key)}>{p.label}</Checkbox>)}</div>
        <div><Button icon={Save} loading={busy} disabled={!dirty} onClick={save}>Save permissions</Button></div></>}</div></div>}
    <Modal open={!!form} onClose={() => setForm(null)} title="New role" footer={<><Button variant="outline" onClick={() => setForm(null)}>Cancel</Button><Button loading={busy} onClick={create}>Create role</Button></>}>{form && <form onSubmit={create} className="stack"><Input label="Role name" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /><Textarea label="Description" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /><p className="hint" style={{ margin: 0 }}>Choose permissions after creating the role.</p></form>}</Modal>
  </div>;
}

function StaffTab({ data }) {
  const toast = useToast(); const [staff, setStaff] = useState(null); const [err, setErr] = useState(''); const [form, setForm] = useState(null); const [busy, setBusy] = useState(false);
  const load = () => api.get('/admin/staff').then(r => setStaff(r.data)).catch(e => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);
  const patch = async (u, body) => { try { await api.patch(`/admin/staff/${u._id}`, body); toast.success('Staff updated'); load(); } catch (e) { toast.error(errMsg(e)); load(); } };
  const create = async e => { e.preventDefault(); setBusy(true); try { await api.post('/admin/staff', form); toast.success('Staff account created'); setForm(null); load(); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); } };
  const roleOpts = data.roles.map(r => ({ value: r.key, label: r.name }));
  if (err) return <ErrorState text={err} onRetry={load} />;
  return <><div className="ad-toolbar"><span className="spacer" /><Button icon={Plus} onClick={() => setForm({ name: '', email: '', password: '', role: data.roles.find(r => r.key !== 'admin')?.key || 'admin' })}>Add staff</Button></div>
    <div className="card"><DataTable rows={staff} loading={!staff} columns={[
      { key: 'name', label: 'Name', primary: true, render: u => <div><b>{u.name}</b><div className="muted" style={{ fontSize: 12.5 }}>{u.email}</div></div> },
      { key: 'role', label: 'Role', stop: true, render: u => <Select aria-label="Role" value={u.role} onChange={e => patch(u, { role: e.target.value })} options={roleOpts} /> },
      { key: 'createdAt', label: 'Added', render: u => dateFmt(u.createdAt) },
      { key: 'isActive', label: 'Active', stop: true, render: u => <Switch checked={u.isActive !== false} onChange={v => patch(u, { isActive: v })} /> }]} /></div>
    <Modal open={!!form} onClose={() => setForm(null)} title="Add staff account" footer={<><Button variant="outline" onClick={() => setForm(null)}>Cancel</Button><Button loading={busy} onClick={create}>Create account</Button></>}>{form && <form onSubmit={create} className="stack"><Input label="Name" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /><Input label="Email" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /><Input label="Temporary password" type="password" autoComplete="new-password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} hint="At least 8 characters with letters and a number. Share it securely." /><Select label="Role" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} options={roleOpts} /></form>}</Modal></>;
}

export default function Roles() {
  const [data, setData] = useState(null); const [err, setErr] = useState(''); const [tab, setTab] = useState('roles');
  const load = () => api.get('/admin/roles').then(r => setData(r.data)).catch(e => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);
  return <><PageHeader title="Roles & permissions" sub="Decide what each team member can see and change." />
    {err ? <ErrorState text={err} onRetry={load} /> : !data ? <Skeleton h={300} r={20} /> : <><Tabs value={tab} onChange={setTab} tabs={[{ value: 'roles', label: 'Roles' }, { value: 'staff', label: 'Staff accounts' }]} /><div style={{ marginTop: 18 }}>{tab === 'roles' ? <RolesTab data={data} reload={load} setData={setData} /> : <StaffTab data={data} />}</div></>}</>;
}
