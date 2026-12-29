import { Switch } from '../../components/ui';
import { Input } from '../../components/ui';
import { Notice, Section, SettingsShell, useSettings } from '../../components/admin/kit';

const CUSTOMER = [['registration', 'Welcome after registration'], ['orderConfirmation', 'Order confirmation'], ['paymentSuccess', 'Payment successful'], ['paymentFailed', 'Payment failed'], ['orderStatus', 'Order status update'], ['enquiryReceived', 'Enquiry received']];
const ADMIN = [['newOrder', 'New order'], ['paymentFailed', 'Payment failed'], ['newEnquiry', 'New enquiry'], ['newCustomer', 'New customer']];

function Matrix({ s, base, rows }) {
  return <div className="ad-matrix"><div className="ad-matrix-head"><span /><b>Email</b><b>WhatsApp</b></div>{rows.map(([k, label]) => <div key={k} className="ad-matrix-row"><span>{label}</span>
    <Switch checked={!!s.get(`${base}.${k}.email`, false)} onChange={v => s.set(`${base}.${k}.email`, v)} label={<span className="sr-only">{label} by email</span>} />
    <Switch checked={!!s.get(`${base}.${k}.whatsapp`, false)} onChange={v => s.set(`${base}.${k}.whatsapp`, v)} label={<span className="sr-only">{label} by WhatsApp</span>} /></div>)}</div>;
}

export default function NotificationSettings() {
  const s = useSettings('notifications');
  return <SettingsShell s={s} title="Notifications" sub="Choose which messages are sent, and on which channel.">
    {s.v && <><Notice>A channel only sends when it is enabled and configured in Email or WhatsApp settings. Failed deliveries are never reported as sent.</Notice>
      <Section title="Customer messages"><Matrix s={s} base="customer" rows={CUSTOMER} /></Section>
      <Section title="Admin alerts"><div className="form-grid cols-2"><Input label="Alert email" type="email" value={s.v.adminEmail} onChange={e => s.set('adminEmail', e.target.value)} hint="Where order and enquiry alerts are sent." /><Input label="Alert WhatsApp number" value={s.v.adminWhatsapp} onChange={e => s.set('adminWhatsapp', e.target.value)} hint="With country code. Uses the Admin alert template." /></div><Matrix s={s} base="admin" rows={ADMIN} /></Section></>}
  </SettingsShell>;
}
