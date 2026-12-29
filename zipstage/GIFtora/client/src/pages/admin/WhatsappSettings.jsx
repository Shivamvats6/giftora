import { useState } from 'react';
import { MessageCircle, PlugZap, RefreshCw, Send } from 'lucide-react';
import api, { errMsg } from '../../lib/api';
import { Button, DataTable, Input, Select, StatusBadge, Switch, Tabs, useToast } from '../../components/ui';
import { CopyButton, Notice, PageHeader, Section, SecretInput, SettingsShell, useList, useSettings } from '../../components/admin/kit';
import { timeAgo } from '../../lib/format';

const EVENTS = [['otp', 'Registration OTP', 'Needs an authentication-category template with a {{1}} code variable.'], ['registration', 'Welcome message', '{{1}} = customer name'], ['orderConfirmation', 'Order confirmation', '{{1}} name, {{2}} order number, {{3}} total'], ['paymentSuccess', 'Payment successful', '{{1}} name, {{2}} order number, {{3}} amount'], ['paymentFailed', 'Payment failed', '{{1}} name, {{2}} order number'], ['orderStatus', 'Order status update', '{{1}} name, {{2}} order number, {{3}} status'], ['enquiryReceived', 'Enquiry received', '{{1}} name, {{2}} reference'], ['adminAlert', 'Admin alert', '{{1}} message']];

function Log() {
  const list = useList('/admin/whatsapp/messages');
  return <div className="card"><DataTable columns={[
    { key: 'direction', label: 'Direction', render: m => m.direction === 'in' ? 'Received' : 'Sent' }, { key: 'to', label: 'Number', render: m => m.to || m.from || '—' }, { key: 'kind', label: 'Type', render: m => m.template || m.kind || 'text' },
    { key: 'status', label: 'Status', render: m => <StatusBadge status={m.status === 'read' || m.status === 'delivered' ? 'delivered' : m.status === 'failed' ? 'failed' : 'pending'} /> }, { key: 'error', label: 'Detail', render: m => m.error || m.text || '—' }, { key: 'createdAt', label: 'When', render: m => timeAgo(m.createdAt) }]}
    rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} empty={<div className="state"><p>No WhatsApp activity yet.</p></div>} /></div>;
}

export default function WhatsappSettings() {
  const s = useSettings('whatsapp'); const toast = useToast(); const [tab, setTab] = useState('setup'); const [busy, setBusy] = useState(''); const [res, setRes] = useState(null); const [to, setTo] = useState(''); const [tpl, setTpl] = useState('hello_world'); const [lang, setLang] = useState('en_US');
  const run = async (key, body) => { setBusy(key); setRes(null); try { const { data } = await api.post('/admin/settings/whatsapp/test', body); setRes({ ok: true, text: data.message }); } catch (e) { setRes({ ok: false, text: errMsg(e) }); } finally { setBusy(''); } };
  const gen = async () => { setBusy('g'); try { const { data } = await api.post('/admin/settings/whatsapp/generate-token'); s.set('verifyToken', data.verifyToken); await s.reload(); toast.success('New verify token generated and saved. Paste it into Meta’s webhook settings.'); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(''); } };
  const head = <><PageHeader title="WhatsApp Business" sub="Official Meta WhatsApp Cloud API." /><Tabs value={tab} onChange={setTab} tabs={[{ value: 'setup', label: 'Setup' }, { value: 'log', label: 'Message log' }]} /></>;
  if (tab === 'log') return <>{head}<div style={{ marginTop: 18 }}><Log /></div></>;
  if (!s.v) return <SettingsShell s={s} title="WhatsApp Business" />;
  return <>{head}
    <div style={{ marginTop: 18 }}><SettingsShell s={s} title="" sub="">
      <Notice icon={MessageCircle}>WhatsApp only lets a business start a chat with an approved message template. Create templates in Meta Business Manager, wait for approval, then enter their exact names below. Until then, those messages are not sent. The rest of the website works normally.</Notice>
      <Section title="Connection"><Switch checked={s.v.enabled} onChange={v => s.set('enabled', v)} label="Enable WhatsApp messaging" hint="When off, no WhatsApp message is sent and phone OTP by WhatsApp is unavailable." />
        <SecretInput label="Permanent access token" value={s.v.accessToken} onChange={v => s.set('accessToken', v)} hint="Create a System User token in Meta Business Settings with whatsapp_business_messaging permission." />
        <div className="form-grid cols-2"><Input label="Phone number ID" value={s.v.phoneNumberId} onChange={e => s.set('phoneNumberId', e.target.value)} /><Input label="Business account ID" value={s.v.businessAccountId} onChange={e => s.set('businessAccountId', e.target.value)} /><Input label="API version" value={s.v.apiVersion} onChange={e => s.set('apiVersion', e.target.value)} placeholder="v21.0" /><Input label="Default country code" value={s.v.defaultCountryCode} onChange={e => s.set('defaultCountryCode', e.target.value.replace(/\D/g, ''))} hint="Added to numbers entered without a country code. India is 91." /></div></Section>
      <Section title="Webhook" sub="Lets WhatsApp report delivery status and incoming replies.">
        <div className="field"><span className="label">Callback URL</span><div className="row"><Input readOnly value={s.meta.webhookUrl || ''} /><CopyButton text={s.meta.webhookUrl || ''} /></div></div>
        <div className="field"><span className="label">Verify token</span><div className="row"><Input value={s.v.verifyToken || ''} onChange={e => s.set('verifyToken', e.target.value)} placeholder="Generate or type your own" /><Button variant="soft" size="sm" icon={RefreshCw} loading={busy === 'g'} onClick={gen}>Generate</Button><CopyButton text={s.v.verifyToken || ''} /></div></div>
        <SecretInput label="App secret" value={s.v.appSecret} onChange={v => s.set('appSecret', v)} hint="Required. Incoming webhook calls are rejected unless their signature matches this secret." /></Section>
      <Section title="Message templates" sub="Enter the approved template name and language code for each message. Leave a name empty to skip that message.">
        {EVENTS.map(([k, label, hint]) => <div key={k} className="ad-tplrow"><div><b>{label}</b><div className="muted" style={{ fontSize: 12.5 }}>{hint}</div></div><Input aria-label={`${label} template name`} placeholder="template_name" value={s.get(`templates.${k}.name`)} onChange={e => s.set(`templates.${k}.name`, e.target.value)} /><Input aria-label={`${label} language`} placeholder="en" value={s.get(`templates.${k}.language`)} onChange={e => s.set(`templates.${k}.language`, e.target.value)} /></div>)}
        <Switch checked={s.get('templates.otp.copyButton', true)} onChange={v => s.set('templates.otp.copyButton', v)} label="OTP template has a “Copy code” button" hint="Turn on for Meta authentication templates, which require the code in the button too." /></Section>
      <Section title="Test" sub="Save first, then test with the saved settings.">
        <div className="row row-wrap"><Button variant="outline" icon={PlugZap} loading={busy === 'c'} disabled={s.dirty} onClick={() => run('c', { mode: 'connection' })}>Test connection</Button></div>
        <div className="form-grid cols-3"><Input label="Send to (with country code)" value={to} onChange={e => setTo(e.target.value)} placeholder="9198XXXXXXXX" /><Input label="Template" value={tpl} onChange={e => setTpl(e.target.value)} /><Input label="Language" value={lang} onChange={e => setLang(e.target.value)} /></div>
        <div className="row row-wrap"><Button icon={Send} loading={busy === 't'} disabled={s.dirty || !to} onClick={() => run('t', { mode: 'template', to, template: tpl, language: lang })}>Send test template</Button></div>
        {res && <div className={res.ok ? 'form-ok' : 'form-error'} role="status">{res.text}</div>}</Section>
    </SettingsShell></div></>;
}
