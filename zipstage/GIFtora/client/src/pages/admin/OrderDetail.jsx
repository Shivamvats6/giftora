import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import api, { errMsg } from '../../lib/api';
import { Button, ErrorState, Select, Skeleton, StatusBadge, Textarea, useToast } from '../../components/ui';
import { PageHeader } from '../../components/admin/kit';
import { useApp } from '../../context/AppContext';
import { dateFmt, money } from '../../lib/format';
import { ORDER_STATUSES, PAYMENT_STATUSES } from './Orders';

const opts = a => a.map(v => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }));
const Row = ({ k, v }) => <div className="ad-kv"><span>{k}</span><b>{v || '—'}</b></div>;

export default function OrderDetail() {
  const { id } = useParams(); const { can } = useApp(); const toast = useToast();
  const [o, setO] = useState(null); const [err, setErr] = useState(''); const [st, setSt] = useState({}); const [note, setNote] = useState(''); const [busy, setBusy] = useState('');
  const load = () => api.get(`/admin/orders/${id}`).then(r => { setO(r.data); setSt({ orderStatus: r.data.orderStatus, paymentStatus: r.data.paymentStatus, note: '' }); }).catch(e => setErr(errMsg(e)));
  useEffect(() => { load(); }, [id]); // eslint-disable-line
  if (err) return <ErrorState text={err} onRetry={load} />;
  if (!o) return <div className="stack"><Skeleton h={80} r={20} /><Skeleton h={300} r={20} /></div>;
  const manage = can('orders.manage'); const changed = st.orderStatus !== o.orderStatus || st.paymentStatus !== o.paymentStatus;
  const update = async () => { setBusy('s'); try { const { data } = await api.patch(`/admin/orders/${id}`, st); setO(data); setSt({ orderStatus: data.orderStatus, paymentStatus: data.paymentStatus, note: '' }); toast.success('Order updated'); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(''); } };
  const addNote = async () => { setBusy('n'); try { const { data } = await api.post(`/admin/orders/${id}/notes`, { text: note }); setO(data); setNote(''); toast.success('Note added'); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(''); } };
  const p = o.payment || {};
  return <>
    <PageHeader back={<Link to="/admin/orders" className="ad-back"><ArrowLeft size={16} /> Orders</Link>} title={`Order ${o.orderNumber}`} sub={`Placed ${dateFmt(o.createdAt, true)}`} actions={<><StatusBadge status={o.paymentStatus} /><StatusBadge status={o.orderStatus} /></>} />
    <div className="ad-grid-main">
      <div className="stack">
        <section className="card ad-section"><div className="ad-section-head"><div><h3>Items</h3></div></div><div className="ad-section-body">
          {o.items.map((i, k) => <div key={k} className="ad-line"><div style={{ minWidth: 0 }}><b>{i.name}</b><div className="muted" style={{ fontSize: 12.5 }}>{i.denomination ? `${money(i.denomination)} · ` : ''}Qty {i.quantity}{i.recipientEmail ? ` · for ${i.recipientEmail}` : ''}</div></div><b className="num">{money(i.unitPrice * i.quantity)}</b></div>)}
          <div className="ad-totals"><Row k="Subtotal" v={money(o.subtotal)} />{o.discount > 0 && <Row k={`Discount${o.couponCode ? ` (${o.couponCode})` : ''}`} v={`− ${money(o.discount)}`} />}{o.tax > 0 && <Row k="Tax" v={money(o.tax)} />}{o.shipping > 0 && <Row k="Delivery" v={money(o.shipping)} />}<Row k="Total" v={money(o.total)} /></div>
          {o.giftMessage && <p className="muted" style={{ margin: 0 }}>Gift message: “{o.giftMessage}”</p>}{o.notes && <p className="muted" style={{ margin: 0 }}>Customer note: {o.notes}</p>}</div></section>
        <section className="card ad-section"><div className="ad-section-head"><div><h3>Internal notes</h3><p>Only staff can see these.</p></div></div><div className="ad-section-body">
          {(o.internalNotes || []).map((n, i) => <div key={i} className="ad-note"><p>{n.text}</p><span>{n.by} · {dateFmt(n.at, true)}</span></div>)}
          {manage && <><Textarea aria-label="New note" rows={2} value={note} onChange={e => setNote(e.target.value)} placeholder="Add a note" /><div><Button variant="outline" icon={Send} loading={busy === 'n'} disabled={!note.trim()} onClick={addNote}>Add note</Button></div></>}</div></section>
        <section className="card ad-section"><div className="ad-section-head"><div><h3>History</h3></div></div><div className="ad-section-body"><ol className="ad-timeline">{[...(o.history || [])].reverse().map((h, i) => <li key={i}><b>{String(h.status).replace(/-/g, ' ')}</b>{h.note && <span> — {h.note}</span>}<small>{h.by || 'System'} · {dateFmt(h.at, true)}</small></li>)}</ol></div></section>
      </div>
      <div className="stack">
        {manage && <section className="card ad-section"><div className="ad-section-head"><div><h3>Update order</h3></div></div><div className="ad-section-body">
          <Select label="Order status" value={st.orderStatus} onChange={e => setSt({ ...st, orderStatus: e.target.value })} options={opts(ORDER_STATUSES)} />
          <Select label="Payment status" value={st.paymentStatus} onChange={e => setSt({ ...st, paymentStatus: e.target.value })} options={opts(PAYMENT_STATUSES)} hint="Marking as paid manually is for offline payments. Razorpay payments are confirmed automatically." />
          <Textarea label="Note for history (optional)" rows={2} value={st.note} onChange={e => setSt({ ...st, note: e.target.value })} />
          <Button loading={busy === 's'} disabled={!changed} onClick={update}>Update order</Button></div></section>}
        <section className="card ad-section"><div className="ad-section-head"><div><h3>Customer</h3></div></div><div className="ad-section-body"><Row k="Name" v={o.customer?.name} /><Row k="Email" v={o.customer?.email} /><Row k="Phone" v={o.customer?.phone} />{o.user && <Row k="Account verified" v={`${o.user.emailVerified ? 'Email' : ''}${o.user.emailVerified && o.user.phoneVerified ? ' + ' : ''}${o.user.phoneVerified ? 'Phone' : ''}` || 'No'} />}</div></section>
        <section className="card ad-section"><div className="ad-section-head"><div><h3>Payment</h3></div></div><div className="ad-section-body"><Row k="Method" v={o.paymentMethod === 'razorpay' ? `Razorpay${o.paymentMode ? ` (${o.paymentMode})` : ''}` : o.paymentMethod} /><Row k="Status" v={<StatusBadge status={o.paymentStatus} />} /><Row k="Razorpay order" v={p.razorpayOrderId} /><Row k="Payment ID" v={p.razorpayPaymentId} /><Row k="Paid with" v={[p.method, p.cardNetwork, p.cardLast4 && `•••• ${p.cardLast4}`, p.vpa, p.bank].filter(Boolean).join(' · ')} /><Row k="Paid at" v={p.paidAt && dateFmt(p.paidAt, true)} />{p.failureReason && <Row k="Failure" v={p.failureReason} />}</div></section>
      </div></div></>;
}
