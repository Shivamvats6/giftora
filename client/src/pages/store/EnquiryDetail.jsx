import { Link, Navigate, useParams } from 'react-router-dom';
import { Check, Phone, MessageCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import api, { errMsg } from '../../lib/api';
import { money, dateFmt } from '../../lib/format';
import { Badge, Button, ErrorState, Skeleton, useConfirm, useToast } from '../../components/ui';
import { useFetch, usePageTitle } from '../../components/store/hooks';
import { PageHead } from '../../components/store/Section';

const FLOW = [['new', 'Received'], ['in-review', 'Under review'], ['quote-sent', 'Quote sent'], ['confirmed', 'Confirmed'], ['processing', 'Processing'], ['completed', 'Completed']];
const TONE = { new: 'info', 'in-review': 'warning', 'quote-sent': 'orange', confirmed: 'info', processing: 'info', completed: 'success', closed: 'neutral', cancelled: 'neutral' };

export default function EnquiryDetail() {
  const { id } = useParams(); const { user, settings } = useApp(); const confirm = useConfirm(); const toast = useToast();
  const { data: e, loading, error, reload } = useFetch(() => api.get(`/enquiries/${id}`).then(r => r.data), [id]);
  usePageTitle(e ? `Enquiry ${e.reference}` : 'Enquiry', { noindex: true });
  if (!user) return <Navigate to="/login" replace state={{ from: `/enquiries/${id}` }} />;
  if (loading) return <div className="container"><Skeleton h={320} r={24} /></div>;
  if (error) return <div className="container"><ErrorState text={error} onRetry={reload} /></div>;
  const idx = FLOW.findIndex(f => f[0] === e.status); const ended = ['closed', 'cancelled'].includes(e.status);
  const cancel = async () => { if (!(await confirm({ title: 'Cancel this enquiry?', message: 'Our team will be told that you no longer need this.', confirmText: 'Cancel enquiry', cancelText: 'Keep enquiry', danger: true }))) return; try { await api.post(`/enquiries/${e._id}/cancel`); toast.success('Enquiry cancelled'); reload(); } catch (x) { toast.error(errMsg(x)); } };
  const wa = String(settings?.whatsappChat || '').replace(/\D/g, '');
  const updates = [...(e.updates || [])].reverse();
  return <><PageHead title={`Enquiry ${e.reference}`} subtitle={`Sent ${dateFmt(e.createdAt, true)}`}><div className="row row-wrap" style={{ marginTop: 10 }}><Badge tone={TONE[e.status]}>{e.statusLabel}</Badge>{e.orderNumber && <Badge tone="success">Order {e.orderNumber}</Badge>}</div></PageHead>
    <div className="container st-cols">
      <div className="st-col-main stack" style={{ gap: 18 }}>
        <div className="card card-pad"><p style={{ margin: 0 }}><b>{e.statusLabel}.</b> <span className="muted">{e.hint}</span></p>
          {!ended && <ol className="st-flow">{FLOW.map(([k, l], i) => <li key={k} className={i < idx ? 'done' : i === idx ? 'now' : ''}><i>{i < idx ? <Check size={12} /> : i + 1}</i><span>{l}</span></li>)}</ol>}</div>
        {e.items?.length > 0 && <div className="card card-pad"><h3>Items</h3><div className="stack" style={{ gap: 10, marginTop: 10 }}>{e.items.map((i, k) => <div key={k} className="row" style={{ justifyContent: 'space-between', gap: 12 }}><span><b>{i.name}</b><br /><span className="muted">{money(i.denomination)} value · Qty {i.quantity}</span></span><b className="num">{money(i.unitPrice * i.quantity)}</b></div>)}</div></div>}
        <div className="card card-pad"><h3>Updates from our team</h3>
          <ol className="st-timeline">{updates.map((u, k) => <li key={k}><i /><div><b>{u.title || u.statusLabel}</b>{u.message && <p style={{ margin: '4px 0', whiteSpace: 'pre-wrap' }}>{u.message}</p>}<small>{dateFmt(u.at, true)}</small></div></li>)}</ol></div>
      </div>
      <aside className="st-col-side stack">
        <div className="card card-pad"><dl className="st-sum">{(e.estimatedTotal > 0 || e.finalTotal > 0) && <div className="tot"><dt>{e.finalTotal ? 'Final total' : 'Estimated total'}</dt><dd className="num">{money(e.finalTotal ?? e.estimatedTotal)}</dd></div>}</dl>
          <dl className="st-kv left"><div><dt>Name</dt><dd>{e.name}</dd></div><div><dt>Email</dt><dd>{e.email}</dd></div>{e.phone && <div><dt>Phone</dt><dd>{e.phone}</dd></div>}{e.company && <div><dt>Company</dt><dd>{e.company}</dd></div>}{e.quantity && <div><dt>Quantity</dt><dd>{e.quantity}</dd></div>}{e.budget && <div><dt>Budget</dt><dd>{e.budget}</dd></div>}</dl>
          {e.message && <><h4 style={{ marginTop: 14 }}>Your requirements</h4><p className="muted" style={{ whiteSpace: 'pre-wrap', margin: '4px 0 0' }}>{e.message}</p></>}</div>
        {e.canCancel && <Button variant="outline" block onClick={cancel}>Cancel enquiry</Button>}
        <div className="row row-wrap" style={{ gap: 8 }}>{wa && <a className="btn btn-outline" href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hi, about my enquiry ${e.reference}`)}`} target="_blank" rel="noreferrer"><MessageCircle size={16} /> WhatsApp</a>}<Link to="/contact" className="btn btn-outline"><Phone size={16} /> Contact us</Link></div>
      </aside></div></>;
}
