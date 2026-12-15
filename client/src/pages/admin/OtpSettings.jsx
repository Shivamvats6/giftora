import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import api, { errMsg } from '../../lib/api';
import { Button, Input, Select, Switch, useToast } from '../../components/ui';
import { Notice, Section, SecretInput, SettingsShell, useSettings } from '../../components/admin/kit';

const Num = ({ s, k, label, hint, min = 1, max }) => <Input label={label} hint={hint} type="number" min={min} max={max} value={s.v[k]} onChange={e => s.set(k, e.target.value === '' ? '' : Number(e.target.value))} />;

export default function OtpSettings() {
  const s = useSettings('otp'); const toast = useToast(); const [t, setT] = useState({ channel: 'email', target: '' }); const [busy, setBusy] = useState(false); const [res, setRes] = useState(null);
  const test = async () => { setBusy(true); setRes(null); try { const { data } = await api.post('/admin/settings/otp/test', t); setRes({ ok: true, text: data.message }); } catch (e) { setRes({ ok: false, text: errMsg(e) }); } finally { setBusy(false); } };
  const providers = s.meta.phoneProviders || ['whatsapp', 'msg91', 'twilio', 'console'];
  return <SettingsShell s={s} title="OTP verification" sub="Controls the email and phone codes customers enter when they register.">
    {s.v && <>
      <Section title="Verification steps" sub="Customers always verify email first, then phone.">
        <Switch checked={s.v.emailEnabled} onChange={v => s.set('emailEnabled', v)} label="Email OTP" hint="Send a code to the customer’s email." />
        <Switch checked={s.v.requireEmailVerification} onChange={v => s.set('requireEmailVerification', v)} label="Require email verification to register" />
        <Switch checked={s.v.phoneEnabled} onChange={v => s.set('phoneEnabled', v)} label="Mobile OTP" hint="Send a code to the customer’s mobile number." />
        <Switch checked={s.v.requirePhoneVerification} onChange={v => s.set('requirePhoneVerification', v)} label="Require phone verification to register" />
        {s.v.requireEmailVerification && !s.v.emailEnabled && <Notice tone="warning" icon={ShieldAlert}>Email verification is required but Email OTP is off. New customers will not be able to register.</Notice>}
        {s.v.requirePhoneVerification && !s.v.phoneEnabled && <Notice tone="warning" icon={ShieldAlert}>Phone verification is required but Mobile OTP is off. New customers will not be able to register.</Notice>}</Section>
      <Section title="Code rules"><div className="form-grid cols-3">
        <Num s={s} k="length" label="Code length" min={4} max={8} hint="4 to 8 digits" /><Num s={s} k="expiryMinutes" label="Expires after (minutes)" max={60} /><Num s={s} k="resendCooldownSeconds" label="Resend cooldown (seconds)" min={0} max={600} />
        <Num s={s} k="maxAttempts" label="Maximum wrong attempts" max={10} hint="The code is cancelled after this many." /><Num s={s} k="maxResendsPerHour" label="Maximum sends per hour" hint="Per email or phone number." /><Num s={s} k="ratePerIpPerHour" label="Requests per IP per hour" max={500} /></div>
        <p className="hint" style={{ margin: 0 }}>Codes are generated securely, stored only as hashes, and can be used once.</p></Section>
      <Section title="Delivery providers">
        <div className="form-grid cols-2"><Select label="Email OTP provider" value={s.v.emailProvider} onChange={e => s.set('emailProvider', e.target.value)} options={[{ value: 'smtp', label: 'SMTP (configured in Email settings)' }, { value: 'console', label: 'Console (development only)' }]} hint="Console prints codes on the server and is refused in production." />
          <Select label="Mobile OTP provider" value={s.v.phoneProvider} onChange={e => s.set('phoneProvider', e.target.value)} options={providers.map(p => ({ value: p, label: { whatsapp: 'WhatsApp Cloud API', msg91: 'MSG91 SMS', twilio: 'Twilio SMS', console: 'Console (development only)' }[p] || p }))} /></div>
        {s.v.phoneProvider === 'whatsapp' && <p className="hint" style={{ margin: 0 }}>Uses the OTP template from WhatsApp settings. Configure and approve it first.</p>}
        {s.v.phoneProvider === 'msg91' && <div className="form-grid cols-3"><SecretInput label="MSG91 auth key" value={s.v.msg91?.authKey} onChange={v => s.set('msg91.authKey', v)} /><Input label="Template ID" value={s.get('msg91.templateId')} onChange={e => s.set('msg91.templateId', e.target.value)} hint="DLT-approved template with ##OTP## variable." /><Input label="Sender ID" value={s.get('msg91.senderId')} onChange={e => s.set('msg91.senderId', e.target.value)} /></div>}
        {s.v.phoneProvider === 'twilio' && <div className="form-grid cols-3"><Input label="Account SID" value={s.get('twilio.accountSid')} onChange={e => s.set('twilio.accountSid', e.target.value)} /><SecretInput label="Auth token" value={s.v.twilio?.authToken} onChange={v => s.set('twilio.authToken', v)} /><Input label="From number" value={s.get('twilio.fromNumber')} onChange={e => s.set('twilio.fromNumber', e.target.value)} placeholder="+1…" /></div>}</Section>
      <Section title="Send a test code" sub="Save your settings first. The test code is real but is not stored, so it cannot be used to register.">
        <div className="form-grid cols-3"><Select label="Channel" value={t.channel} onChange={e => setT({ ...t, channel: e.target.value })} options={[{ value: 'email', label: 'Email' }, { value: 'phone', label: 'Mobile' }]} /><Input label={t.channel === 'email' ? 'Email address' : 'Mobile number'} value={t.target} onChange={e => setT({ ...t, target: e.target.value })} /></div>
        <div><Button loading={busy} disabled={s.dirty || !t.target} onClick={test}>Send test code</Button></div>{res && <div className={res.ok ? 'form-ok' : 'form-error'} role="status">{res.text}</div>}</Section></>}
  </SettingsShell>;
}
