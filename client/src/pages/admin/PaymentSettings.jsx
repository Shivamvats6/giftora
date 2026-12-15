import { useState } from 'react';
import { AlertTriangle, CheckCircle2, PlugZap, ShieldCheck } from 'lucide-react';
import api, { errMsg } from '../../lib/api';
import { Button, Input, Switch, Textarea, useConfirm, useToast } from '../../components/ui';
import { CopyButton, Notice, Section, Segmented, SecretInput, SettingsShell, useSettings } from '../../components/admin/kit';

export default function PaymentSettings() {
  const s = useSettings('payment'); const toast = useToast(); const confirm = useConfirm(); const [testing, setTesting] = useState(false); const [result, setResult] = useState(null);
  if (!s.v) return <SettingsShell s={s} title="Payment gateway" />;
  const mode = s.get('mode', 'test'); const creds = s.get(mode, {}); const m = s.meta;
  const test = async () => {
    setTesting(true); setResult(null);
    try { const { data } = await api.post('/admin/settings/payment/test', { mode, keyId: creds.keyId, keySecret: creds.keySecret }); setResult({ ok: true, text: data.message }); }
    catch (e) { setResult({ ok: false, text: errMsg(e) }); } finally { setTesting(false); }
  };
  const setMode = async v => { if (v === 'live' && !(await confirm({ title: 'Switch to live mode?', message: 'Real customer payments will be charged using your live Razorpay keys. Save to apply.', confirmText: 'Use live mode' }))) return; s.set('mode', v); setResult(null); };
  const toggleOnline = v => { if (v && !(creds.keyId && creds.keySecret)) toast.info(`Add your ${mode} Key ID and Key Secret, then save. Checkout stays in enquiry mode until both exist.`); s.set('onlineEnabled', v); };
  const status = m.onlineActive ? ['success', `Online payments are live in ${m.activeMode} mode.`] : s.v.onlineEnabled && !m.onlineReady ? ['warning', 'Online payments are switched on but the selected mode has no credentials, so customers see the enquiry form.'] : ['info', 'Online payments are off. Customers see the “Send Enquiry” flow at checkout and Razorpay is not loaded.'];
  return <SettingsShell s={s} title="Payment gateway" sub="Razorpay credentials are stored encrypted on the server and are never sent back to the browser.">
    <Notice tone={status[0]} icon={status[0] === 'success' ? CheckCircle2 : AlertTriangle}>{status[1]}</Notice>
    <Section title="Online payments" sub="Turn this off to pause card, UPI and net banking payments without removing your keys.">
      <Switch checked={s.v.onlineEnabled} onChange={toggleOnline} label="Accept online payments with Razorpay" hint="When off, checkout hides the payment option and collects an enquiry instead." />
      <div className="field"><span className="label">Mode</span><Segmented value={mode} onChange={setMode} options={[{ value: 'test', label: 'Test mode' }, { value: 'live', label: 'Live mode' }]} /><span className="hint">Test and live keys are stored separately. Only the selected mode is used at checkout.</span></div>
    </Section>
    <Section title={`${mode === 'live' ? 'Live' : 'Test'} credentials`} sub="Create keys in Razorpay Dashboard → Account & Settings → API Keys.">
      <div className="form-grid cols-2"><Input label="Key ID" placeholder={mode === 'live' ? 'rzp_live_…' : 'rzp_test_…'} value={creds.keyId || ''} onChange={e => s.set(`${mode}.keyId`, e.target.value)} autoComplete="off" spellCheck={false} />
        <SecretInput label="Key secret" value={creds.keySecret} onChange={v => s.set(`${mode}.keySecret`, v)} /></div>
      <SecretInput label="Webhook secret (recommended)" value={creds.webhookSecret} onChange={v => s.set(`${mode}.webhookSecret`, v)} hint="Used to verify Razorpay webhook calls. Set the same secret in Razorpay → Webhooks." />
      <div className="row row-wrap"><Button variant="outline" icon={PlugZap} loading={testing} onClick={test}>Test connection</Button>{result && <span className={result.ok ? 'form-ok' : 'form-error'} role="status" style={{ flex: 1, minWidth: 220 }}>{result.text}</span>}</div>
      <p className="hint" style={{ margin: 0 }}>Testing uses the values currently typed here, even before you save.</p>
    </Section>
    <Section title="Webhook" sub="Optional but recommended: confirms payments even if the customer closes the browser.">
      <div className="field"><span className="label">Webhook URL</span><div className="row"><Input readOnly value={m.webhookUrl || ''} /><CopyButton text={m.webhookUrl || ''} /></div><span className="hint">In Razorpay → Webhooks, add this URL and enable payment.captured, payment.failed and order.paid. This URL must be publicly reachable (use your deployed API address).</span></div>
    </Section>
    <Section title="Customer messages">
      <Textarea label="Payment instructions" value={s.v.instructions || ''} onChange={e => s.set('instructions', e.target.value)} hint="Shown on checkout when online payment is available." />
      <div className="form-grid cols-2"><Input label="Enquiry title" value={s.v.enquiryTitle || ''} onChange={e => s.set('enquiryTitle', e.target.value)} /><Input label="Enquiry button label" value={s.v.enquiryButton || ''} onChange={e => s.set('enquiryButton', e.target.value)} hint="For example “Send Enquiry” or “Request a Quote”." /></div>
      <Textarea label="Enquiry text" value={s.v.enquiryText || ''} onChange={e => s.set('enquiryText', e.target.value)} hint="Shown above the enquiry form when online payments are off." />
    </Section>
    <Notice icon={ShieldCheck}>Payments are confirmed only after the server verifies Razorpay’s signature. A success message in the browser alone never marks an order as paid.</Notice>
  </SettingsShell>;
}
