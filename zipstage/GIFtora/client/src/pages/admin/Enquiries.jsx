import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Mail, MessageCircle, Trash2, Send } from 'lucide-react';
import api, { download, errMsg } from '../../lib/api';
import { Button, Checkbox, DataTable, Drawer, EmptyState, Input, Loader, SearchInput, Select, StatusBadge, Tabs, Textarea, useConfirm, useToast } from '../../components/ui';
import { PageHeader, Chips, useList } from '../../components/admin/kit';
import { dateFmt, money, timeAgo } from '../../lib/format';

const STATUSES = ['new', 'in-review', 'quote-sent', 'confirmed', 'processing', 'completed', 'closed', 'cancelled'];
const fill = (t, vars) => String(t || '').replace(/\{\{(\w+)\}\}/g, (m, k) => vars?.[k] ?? m);
const label = s => s.replace(/-/g, ' ').replace(/^\w/, c => c.toUpperCase());

function UpdateBox({ e, meta, setE, onChange }) {
  const toast = useToast(); const confirm = useConfirm(); const closedFinal = e.status === 'completed';
  const [f, setF] = useState({ status: e.status, templateKey: '', message: '', notifyEmail: true, notifyWhatsapp: false, finalTotal: e.finalTotal ?? e.estimatedTotal ?? '', paymentNote: '' }); const [busy, setBusy] = useState(false);
  const tpls = (meta?.templates || {})[f.status] || [];
  const pick = key => { const t = tpls.find(x => x.key === key); setF(v => ({ ...v, templateKey: key, message: t ? fill(t.message, e.templateVars) : v.message })); };
  const changeStatus = st => setF(v => ({ ...v, status: st, templateKey: '', message: '' }));
  const post = async () => {
    if (f.status === 'completed' && !(await confirm({ title: 'Complete this enquiry?', message: 'It will move to Orders as a completed order, stock will be updated and this cannot be undone.', confirmText: 'Complete' }))) return;
    setBusy(true);
    try { const { data } = await api.post(`/admin/enquiries/${e._id}/update`, { ...f, finalTotal: f.status === 'completed' ? Number(f.finalTotal) || undefined : undefined }); setE(data.enquiry); setF(v => ({ ...v, templateKey: '', message: '' })); toast.success(f.status === e.status ? 'Message posted' : 'Status updated'); onChange(); }
    catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };
  if (closedFinal) return <div className="card card-pad"><b>Completed</b><p className="muted" style={{ margin: '6px 0 0' }}>This enquiry is now an order{e.orderNumber ? ` (${e.orderNumber})` : ''} and is listed under Orders.</p></div>;
  return <div className="card card-pad stack"><b>Update customer</b><span className="muted" style={{ fontSize: 13, marginTop: -6 }}>Shown on the customer's Orders &amp; Enquiries page.</span>
    <Select label="Status" value={f.status} onChange={x => changeStatus(x.target.value)} options={STATUSES.filter(x => x !== 'new' || e.status === 'new').map(x => ({ value: x, label: meta?.statuses?.[x]?.label || label(x) }))} />
    {tpls.length > 0 && <Select label="Ready-made message" value={f.templateKey} onChange={x => pick(x.target.value)} placeholder="Choose a template (optional)" options={tpls.map(t => ({ value: t.key, label: t.label }))} />}
    <Textarea label="Message to customer" rows={5} value={f.message} onChange={x => setF({ ...f, message: x.target.value })} placeholder="Write your own message or pick a template above" hint={/\[[^\]]+\]/.test(f.message) ? 'Replace the [bracketed] parts before sending.' : undefined} />
    {f.status === 'completed' && <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))' }}><Input label="Final total (₹)" type="number" value={f.finalTotal} onChange={x => setF({ ...f, finalTotal: x.target.value })} /><Input label="Payment note" value={f.paymentNote} onChange={x => setF({ ...f, paymentNote: x.target.value })} placeholder="e.g. Paid by bank transfer" /></div>}
    <div className="row row-wrap" style={{ gap: 16 }}><Checkbox checked={f.notifyEmail} onChange={v => setF({ ...f, notifyEmail: v })}>Email the customer</Checkbox><Checkbox checked={f.notifyWhatsapp} onChange={v => setF({ ...f, notifyWhatsapp: v })}>Send WhatsApp</Checkbox></div>
    <div><Button icon={Send} loading={busy} disabled={f.status === e.status && !f.message.trim()} onClick={post}>{f.status === e.status ? 'Post message' : 'Update status'}</Button></div></div>;
}

function Detail({ id, onChange, onClose }) {
  const [meta, setMeta] = useState(null); useEffect(() => { api.get('/admin/enquiries/meta').then(r => setMeta(r.data)).catch(() => {}); }, []);
  const [e, setE] = useState(null); const [err, setErr] = useState(''); const [note, setNote] = useState(''); const [reply, setReply] = useState({ channel: 'email', subject: '', message: '' }); const [busy, setBusy] = useState(''); const toast = useToast();
  const load = () => api.get(`/admin/enquiries/${id}`).then(r => setE(r.data)).catch(x => setErr(errMsg(x)));
  useEffect(() => { load(); }, [id]); // eslint-disable-line
  const patch = async body => { setBusy('p'); try { const { data } = await api.patch(`/admin/enquiries/${id}`, body); setE(data); onChange(); return true; } catch (x) { toast.error(errMsg(x)); } finally { setBusy(''); } };
  const send = async () => { setBusy('r'); try { const { data } = await api.post(`/admin/enquiries/${id}/reply`, reply); setE(data.enquiry); setReply({ ...reply, message: '' }); toast.success('Message sent'); onChange(); } catch (x) { toast.error(errMsg(x)); load(); } finally { setBusy(''); } };
  if (err) return <div style={{ padding: 22 }} className="form-error">{err}</div>;
  if (!e) return <Loader />;
  return <div className="stack" style={{ padding: 22 }}>
    <div><span className="muted num">{e.reference}</span><h3 style={{ margin: '2px 0' }}>{e.name}</h3><div className="muted">{e.email}{e.phone ? ` · ${e.phone}` : ''}{e.company ? ` · ${e.company}` : ''}</div><div className="muted" style={{ fontSize: 13 }}>{dateFmt(e.createdAt, true)} · via {e.source}</div></div>
    <div className="row row-wrap" style={{ gap: 8 }}><StatusBadge status={e.status} />{e.linkedOrder && <Link className="btn btn-outline btn-sm" to={`/admin/orders/${e.order}`}>Order {e.linkedOrder.orderNumber}</Link>}</div>
    <UpdateBox key={e.status + (e.updates?.length || 0)} e={e} meta={meta} setE={setE} onChange={onChange} />
    {e.updates?.length > 0 && <div className="card card-pad"><b>Updates sent to customer</b><div className="ad-timeline-wrap">{[...e.updates].reverse().map((u, i) => <div key={i} className="ad-note"><p><b>{u.title}</b>{u.message ? <><br />{u.message}</> : null}</p><span>{u.by} · {dateFmt(u.at, true)}{u.channels?.length ? ` · ${u.channels.join(', ')}` : ''}</span></div>)}</div></div>}
    {e.message && <div className="card card-pad"><b>Requirements</b><p style={{ margin: '6px 0 0', whiteSpace: 'pre-wrap' }}>{e.message}</p>{(e.quantity || e.budget) && <p className="muted" style={{ margin: '6px 0 0' }}>{e.quantity && `Quantity: ${e.quantity}`} {e.budget && `· Budget: ${e.budget}`}</p>}</div>}
    {e.items?.length > 0 && <div className="card card-pad"><b>Requested items</b>{e.items.map((i, k) => <div key={k} className="ad-line"><span>{i.name}{i.denomination ? ` · ${money(i.denomination)}` : ''} × {i.quantity}</span><span className="num">{money((i.unitPrice || 0) * i.quantity)}</span></div>)}{e.estimatedTotal > 0 && <div className="ad-line"><b>Estimated total</b><b className="num">{money(e.estimatedTotal)}</b></div>}</div>}
    <div className="card card-pad stack"><b>Contact customer</b>
      <Tabs value={reply.channel} onChange={c => setReply({ ...reply, channel: c })} tabs={[{ value: 'email', label: 'Email', icon: Mail }, { value: 'whatsapp', label: 'WhatsApp', icon: MessageCircle }]} />
      {reply.channel === 'email' && <Input aria-label="Subject" value={reply.subject} onChange={x => setReply({ ...reply, subject: x.target.value })} placeholder={`Re: your enquiry ${e.reference}`} />}
      <Textarea aria-label="Message" rows={4} value={reply.message} onChange={x => setReply({ ...reply, message: x.target.value })} placeholder="Write your message" hint={reply.channel === 'whatsapp' ? 'WhatsApp text messages are delivered only if the customer messaged you in the last 24 hours. Otherwise use email.' : undefined} />
      <div><Button icon={reply.channel === 'email' ? Mail : MessageCircle} loading={busy === 'r'} disabled={!reply.message.trim()} onClick={send}>Send {reply.channel === 'email' ? 'email' : 'WhatsApp message'}</Button></div>
      {e.contactLog?.length > 0 && <div className="ad-timeline-wrap">{[...e.contactLog].reverse().map((c, i) => <div key={i} className="ad-note"><p>{c.message}</p><span>{c.channel} · {c.by} · {timeAgo(c.at)} · {c.ok ? 'Sent' : `Failed${c.error ? `: ${c.error}` : ''}`}</span></div>)}</div>}</div>
    <div className="card card-pad stack"><b>Internal notes</b>{(e.notes || []).map((n, i) => <div key={i} className="ad-note"><p>{n.text}</p><span>{n.by} · {dateFmt(n.at, true)}</span></div>)}
      <Textarea aria-label="Note" rows={2} value={note} onChange={x => setNote(x.target.value)} placeholder="Add a note" /><div><Button variant="outline" loading={busy === 'p'} disabled={!note.trim()} onClick={async () => { if (await patch({ noteText: note })) setNote(''); }}>Add note</Button></div></div>
    <Button variant="ghost" onClick={onClose}>Close</Button></div>;
}

function Subscribers() {
  const list = useList('/admin/subscribers', { limit: 30 }); const toast = useToast(); const confirm = useConfirm();
  const del = async s => { if (!(await confirm({ title: 'Remove subscriber?', message: s.email, confirmText: 'Remove', danger: true }))) return; try { await api.delete(`/admin/subscribers/${s._id}`); list.reload(); } catch (e) { toast.error(errMsg(e)); } };
  return <><div className="ad-toolbar"><SearchInput className="ad-search" value={list.params.search || ''} onChange={v => list.set({ search: v })} placeholder="Search email" /></div>
    <div className="card"><DataTable columns={[{ key: 'email', label: 'Email', primary: true }, { key: 'createdAt', label: 'Subscribed', render: s => dateFmt(s.createdAt) }, { key: '_a', label: '', right: true, stop: true, hideLabel: true, render: s => <Button variant="ghost" size="sm" icon={Trash2} aria-label="Remove" onClick={() => del(s)} /> }]} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} empty={<EmptyState title="No subscribers yet" text="Newsletter sign-ups from your homepage appear here." />} /></div></>;
}

export default function Enquiries() {
  const [tab, setTab] = useState('enquiries'); const list = useList('/admin/enquiries', { status: 'open' }); const [sel, setSel] = useState(null); const toast = useToast();
  const cols = [
    { key: 'reference', label: 'Enquiry', primary: true, render: e => <div><b className="num">{e.reference}</b><div className="muted" style={{ fontSize: 12.5 }}>{dateFmt(e.createdAt, true)}</div></div> },
    { key: 'name', label: 'Customer', render: e => <div><b>{e.name}</b><div className="muted" style={{ fontSize: 12.5 }}>{e.email}</div></div> },
    { key: 'source', label: 'Source', render: e => label(e.source || 'checkout') },
    { key: 'estimatedTotal', label: 'Estimate', render: e => e.estimatedTotal ? <span className="num">{money(e.estimatedTotal)}</span> : '—' },
    { key: 'status', label: 'Status', render: e => <StatusBadge status={e.status} /> }];
  return <>
    <PageHeader title="Enquiries" sub="Requests from customers when online payment is off, plus contact and corporate forms." actions={tab === 'enquiries' && <Button variant="outline" icon={Download} onClick={() => download('/admin/enquiries/export', list.params, 'enquiries.csv').catch(e => toast.error(errMsg(e)))}>Export CSV</Button>} />
    <Tabs value={tab} onChange={setTab} tabs={[{ value: 'enquiries', label: 'Enquiries' }, { value: 'subscribers', label: 'Newsletter' }]} />
    <div style={{ marginTop: 18 }}>{tab === 'subscribers' ? <Subscribers /> : <>
      <Chips value={list.params.status || ''} onChange={v => list.set({ status: v })} options={[{ value: 'open', label: 'Open' }, ...STATUSES.filter(x => x !== 'completed').map(x => ({ value: x, label: label(x) })), { value: 'closed', label: 'All closed' }, { value: '', label: 'All' }]} />
      <div className="ad-toolbar"><SearchInput className="ad-search" value={list.params.search || ''} onChange={v => list.set({ search: v })} placeholder="Reference, name, email, phone" /></div>
      <div className="card"><DataTable columns={cols} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onRowClick={e => setSel(e._id)} empty={<EmptyState title="No enquiries" text="When online payments are switched off, checkout enquiries land here. Completed enquiries move to Orders." />} /></div></>}</div>
    <Drawer open={!!sel} onClose={() => setSel(null)} side="right">{sel && <Detail key={sel} id={sel} onChange={list.reload} onClose={() => setSel(null)} />}</Drawer>
  </>;
}
