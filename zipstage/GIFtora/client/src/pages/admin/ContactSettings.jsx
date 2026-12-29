import { Input, Textarea } from '../../components/ui';
import { Section, SettingsShell, useSettings } from '../../components/admin/kit';
export default function ContactSettings() {
  const s = useSettings('contact');
  return <SettingsShell s={s} title="Contact information" sub="Shown on the Contact page, footer and WhatsApp button.">{s.v && <Section title="Business contact"><div className="form-grid cols-2"><Input label="Support email" type="email" value={s.v.supportEmail} onChange={e => s.set('supportEmail', e.target.value)} /><Input label="Phone" value={s.v.phone} onChange={e => s.set('phone', e.target.value)} /><Input label="WhatsApp number" value={s.v.whatsapp} onChange={e => s.set('whatsapp', e.target.value)} hint="With country code, digits only. Shows a chat button in the store." /><Input label="Opening hours" value={s.v.hours} onChange={e => s.set('hours', e.target.value)} /></div><Textarea label="Address" rows={3} value={s.v.address} onChange={e => s.set('address', e.target.value)} /><Input label="Map link" value={s.v.mapUrl} onChange={e => s.set('mapUrl', e.target.value)} hint="Google Maps share link." /></Section>}</SettingsShell>;
}
