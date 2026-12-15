import { useEffect, useState } from 'react';
import { Download, Mail, MessageCircle, Trash2 } from 'lucide-react';
import api, { download, errMsg } from '../../lib/api';
import { Button, DataTable, Drawer, EmptyState, Input, Loader, SearchInput, Select, StatusBadge, Tabs, Textarea, useConfirm, useToast } from '../../components/ui';
import { PageHeader, Chips, useList } from '../../components/admin/kit';
import { dateFmt, money, timeAgo } from '../../lib/format';

const STATUSES = ['new', 'contacted', 'in-discussion', 'converted', 'closed'];
const label = s => s.replace(/-/g, ' ').replace(/^\w/, c => c.toUpperCase());

function Detail({ id, onChange, onClose }) {
  const [e, setE] = useState(null); const [err, setErr] = useState(''); const [note, setNote] = useState(''); const [reply, setReply] = useState({ channel: 'email', subject: '', message: '' }); const [busy, setBusy] = useState(''); const toast = useToast();
  const load = () => api.get(`/admin/enquiries/${id}`).then(r => setE(r.data)).catch(x => setErr(errMsg(x)));
  useEffect(() => { load(); }, [id]); // eslint-disable-line
  const patch = async body => { setBusy('p'); try { const { data } = await api.patch(`/admin/enquiries/${id}`, body); setE(data); onChange(); return true; } catch (x) { toast.error(errMsg(x)); } finally { setBusy(''); } };
  const send = async () => { setBusy('r'); try { const { data } = await api.post(`/admin/enquiries/${id}/reply`, reply); setE(data.enquiry); setReply({ ...reply, message: '' }); toast.success('Message sent'); onChange(); } catch (x) { toast.error(errMsg(x)); load(); } finally { setBusy(''); } };
  if (err) return <div style={{ padding: 22 }} className="form-error">{err}</div>;
  if (!e) return <Loader />;
  return <div className="stack" style={{ padding: 22 }}>
    <div><span className="muted num">{e.reference}</span><h3 style={{ margin: '2px 0' }}>{e.name}</h3><div className="muted">{e.email}{e.phone ? ` · ${e.phone}` : ''}{e.company ? ` · ${e.company}` : ''}</div><div className="muted" style={{ fontSize: 13 }}>{dateFmt(e.createdAt, true)} · via {e.source}</div></div>
    <Select label="Status" value={e.status} onChange={x => patch({ status: x.target.value }).then(ok => ok && toast.success('Status updated'))} options={STATUSES.map(s => ({ value: s, label: label(s) }))} />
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
  const [tab, setTab] = useState('enquiries'); const list = useList('/admin/enquiries'); const [sel, setSel] = useState(null); const toast = useToast();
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
      <Chips value={list.params.status || ''} onChange={v => list.set({ status: v })} options={[{ value: '', label: 'All' }, ...STATUSES.map(s => ({ value: s, label: label(s) }))]} />
      <div className="ad-toolbar"><SearchInput className="ad-search" value={list.params.search || ''} onChange={v => list.set({ search: v })} placeholder="Reference, name, email, phone" /></div>
      <div className="card"><DataTable columns={cols} rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} onRowClick={e => setSel(e._id)} empty={<EmptyState title="No enquiries" text="When online payments are switched off, checkout enquiries land here." />} /></div></>}</div>
    <Drawer open={!!sel} onClose={() => setSel(null)} side="right">{sel && <Detail key={sel} id={sel} onChange={list.reload} onClose={() => setSel(null)} />}</Drawer>
  </>;
}
