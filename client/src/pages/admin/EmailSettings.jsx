import { useEffect, useState } from 'react';
import { RotateCcw, Save, Send } from 'lucide-react';
import api, { errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { Button, Input, Select, Skeleton, Switch, Tabs, Textarea, useConfirm, useToast } from '../../components/ui';
import { Notice, PageHeader, Section, SecretInput, SettingsShell, useSettings } from '../../components/admin/kit';

function Smtp() {
  const s = useSettings('email'); const { user } = useApp(); const toast = useToast(); const [to, setTo] = useState(user.email); const [busy, setBusy] = useState(false);
  const send = async () => { setBusy(true); try { const { data } = await api.post('/admin/settings/email/test', { to }); toast.success(data.message); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  if (!s.v) return <SettingsShell s={s} title="" />;
  return <SettingsShell s={s} title="Email" sub="Used for OTP codes, order emails and enquiry replies.">
    <Section title="SMTP server" sub="Works with any provider: Gmail app password, Amazon SES, Zoho, SendGrid SMTP, Brevo and others.">
      <Switch checked={s.v.enabled} onChange={v => s.set('enabled', v)} label="Enable email notifications" hint="When off, no email is sent and email OTP cannot be delivered." />
      <div className="form-grid cols-2"><Input label="SMTP host" value={s.v.host} onChange={e => s.set('host', e.target.value)} placeholder="smtp.example.com" /><Input label="Port" type="number" value={s.v.port} onChange={e => s.set('port', e.target.value)} />
        <Select label="Encryption" value={s.v.secure} onChange={e => s.set('secure', e.target.value)} options={[{ value: 'tls', label: 'TLS / STARTTLS (port 587)' }, { value: 'ssl', label: 'SSL (port 465)' }, { value: 'none', label: 'None (not recommended)' }]} />
        <Input label="Username" value={s.v.username} onChange={e => s.set('username', e.target.value)} autoComplete="off" /><SecretInput label="Password" value={s.v.password} onChange={v => s.set('password', v)} /></div>
    </Section>
    <Section title="Sender">
      <div className="form-grid cols-2"><Input label="Sender name" value={s.v.fromName} onChange={e => s.set('fromName', e.target.value)} /><Input label="Sender email" type="email" value={s.v.fromEmail} onChange={e => s.set('fromEmail', e.target.value)} hint="Must be allowed by your SMTP provider." /><Input label="Reply-to (optional)" type="email" value={s.v.replyTo} onChange={e => s.set('replyTo', e.target.value)} /></div>
    </Section>
    <Section title="Send a test email" sub="Save your settings first. The test connects to your SMTP server and sends a real email.">
      <div className="row row-wrap"><Input type="email" value={to} onChange={e => setTo(e.target.value)} aria-label="Test recipient" style={{ minWidth: 240 }} /><Button icon={Send} loading={busy} onClick={send} disabled={s.dirty}>Send test email</Button>{s.dirty && <span className="hint">Save changes to enable the test.</span>}</div>
    </Section>
  </SettingsShell>;
}

function Templates() {
  const [list, setList] = useState(null); const [err, setErr] = useState(''); const [key, setKey] = useState(null); const [draft, setDraft] = useState(null); const [html, setHtml] = useState(''); const [busy, setBusy] = useState(false);
  const toast = useToast(); const confirm = useConfirm(); 
  const load = () => api.get('/admin/email-templates').then(r => { setList(r.data); setKey(k => k || r.data[0].key); }).catch(e => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);
  const cur = list?.find(t => t.key === key);
  useEffect(() => { if (cur) setDraft({ subject: cur.subject, body: cur.body, enabled: cur.enabled }); }, [key, list]); // eslint-disable-line
  useEffect(() => { if (!draft || !key) return; const t = setTimeout(() => api.post(`/admin/email-templates/${key}/preview`, draft).then(r => setHtml(r.data.html)).catch(() => {}), 350); return () => clearTimeout(t); }, [draft, key]);
  if (err) return <div className="form-error">{err}</div>;
  if (!list || !draft) return <Skeleton h={360} r={20} />;
  const dirty = draft.subject !== cur.subject || draft.body !== cur.body || draft.enabled !== cur.enabled;
  const insert = v => { const el = document.getElementById("tpl-body"); const at = el?.selectionStart ?? draft.body.length; setDraft(d => ({ ...d, body: d.body.slice(0, at) + `{{${v}}}` + d.body.slice(at) })); setTimeout(() => el?.focus(), 0); };
  const save = async () => { setBusy(true); try { await api.put(`/admin/email-templates/${key}`, draft); toast.success('Template saved'); await load(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  const reset = async () => { if (!(await confirm({ title: 'Reset to default?', message: 'Your edits to this template will be replaced.', confirmText: 'Reset' }))) return; try { await api.delete(`/admin/email-templates/${key}`); toast.success('Template reset'); await load(); } catch (e) { toast.error(errMsg(e)); } };
  return <div className="ad-tpl">
    <div className="card ad-tpl-list" role="listbox" aria-label="Templates">{list.map(t => <button key={t.key} role="option" aria-selected={t.key === key} className={t.key === key ? 'on' : ''} onClick={() => setKey(t.key)}><span>{t.label}</span>{t.customized && <i title="Edited" />}{!t.enabled && <small>Off</small>}</button>)}</div>
    <div className="stack">
      <div className="card card-pad stack"><Switch checked={draft.enabled} onChange={v => setDraft({ ...draft, enabled: v })} label="Send this email" />
        <Input label="Subject" value={draft.subject} onChange={e => setDraft({ ...draft, subject: e.target.value })} />
        <Textarea label="Message" id="tpl-body" rows={9} value={draft.body} onChange={e => setDraft({ ...draft, body: e.target.value })} hint="Leave a blank line between paragraphs. A line containing only a number code is shown as a highlighted code." />
        <div><span className="label">Insert variable</span><div className="row row-wrap" style={{ marginTop: 8, gap: 6 }}>{cur.vars.map(v => <button key={v} type="button" className="chip" onClick={() => insert(v)}>{`{{${v}}}`}</button>)}</div></div>
        <div className="row row-wrap"><Button icon={Save} loading={busy} disabled={!dirty} onClick={save}>Save template</Button><Button variant="ghost" icon={RotateCcw} onClick={reset} disabled={!cur.customized}>Reset to default</Button></div></div>
      <div className="card ad-preview"><div className="card-head"><h3>Preview</h3><span className="sub">Sample data</span></div><iframe title="Email preview" sandbox="" srcDoc={html} /></div>
    </div></div>;
}

export default function EmailSettings() {
  const [tab, setTab] = useState('smtp');
  return <><PageHeader title="Email" sub="SMTP connection and the templates customers receive." /><Tabs value={tab} onChange={setTab} tabs={[{ value: 'smtp', label: 'SMTP settings' }, { value: 'templates', label: 'Templates' }]} /><div style={{ marginTop: 18 }}>{tab === 'smtp' ? <Smtp /> : <Templates />}</div></>;
}
