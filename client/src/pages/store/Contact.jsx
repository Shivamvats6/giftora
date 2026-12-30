import { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import api, { errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { Button, Input, Textarea } from '../../components/ui';
import { usePageTitle } from '../../components/store/hooks';
import { PageHead } from '../../components/store/Section';

export default function Contact() {
  usePageTitle('Contact us', { description: 'Questions about an order, bulk gifting or partnerships? Reach the team by email, phone or WhatsApp.' });
  const { settings: s, user } = useApp();
  const [f, setF] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '', message: '', website: '' });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [ref, setRef] = useState('');
  const submit = async e => { e.preventDefault(); setBusy(true); setErr(''); try { const { data } = await api.post('/enquiries', { ...f, source: 'contact' }); setRef(data.reference || 'sent'); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } };
  const info = [[Mail, 'Email', s.supportEmail, s.supportEmail && `mailto:${s.supportEmail}`], [Phone, 'Phone', s.phone, s.phone && `tel:${s.phone}`], [MapPin, 'Address', s.address], [Clock, 'Hours', s.hours]].filter(r => r[2]);
  return <><PageHead title="Contact us" subtitle="Questions about an order, a gift or a bulk purchase? We usually reply within one working day." />
    <div className="container st-contact">
      <div className="stack">{info.map(([I, l, v, href]) => <div key={l} className="card card-pad row" style={{ alignItems: 'flex-start' }}><span className="st-ico"><I size={20} /></span><div><small className="muted">{l}</small><div>{href ? <a href={href} className="st-link">{v}</a> : v}</div></div></div>)}</div>
      {ref ? <div className="st-done card card-pad"><span className="st-done-ico"><CheckCircle2 size={34} /></span><h2>Message received</h2><p className="muted">Thanks, {f.name.split(' ')[0]}. We will reply to {f.email}.</p></div>
        : <form className="card card-pad stack" onSubmit={submit}>{err && <div className="form-error" role="alert">{err}</div>}
          <div className="form-grid cols-2"><Input label="Name" required value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /><Input label="Email" type="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></div>
          <Input label="Phone (optional)" type="tel" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} />
          <Textarea label="How can we help?" required minLength={5} value={f.message} onChange={e => setF({ ...f, message: e.target.value })} />
          <input value={f.website} onChange={e => setF({ ...f, website: e.target.value })} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: '-9999px', opacity: 0 }} />
          <Button type="submit" size="lg" icon={Send} loading={busy}>Send message</Button></form>}
    </div></>;
}
