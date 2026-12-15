import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button, Input, Select, Switch, Tabs, Textarea } from '../../components/ui';
import { Section, SettingsShell, useSettings, PageHeader } from '../../components/admin/kit';

function General() {
  const s = useSettings('general');
  return <SettingsShell s={s} title="" >{s.v && <Section title="Store basics">
    <div className="form-grid cols-2"><Input label="Store name" value={s.v.siteName} onChange={e => s.set('siteName', e.target.value)} /><Input label="Tagline" value={s.v.tagline} onChange={e => s.set('tagline', e.target.value)} />
      <Select label="Currency" value={s.v.currency} onChange={e => { const c = e.target.value; s.set('currency', c); s.set('currencySymbol', { INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'AED ' }[c] || c + ' '); }} options={['INR', 'USD', 'EUR', 'GBP', 'AED']} hint="Razorpay accepts INR by default." /><Input label="Locale" value={s.v.locale} onChange={e => s.set('locale', e.target.value)} hint="For number formats, e.g. en-IN" /></div>
    <Input label="Announcement bar" value={s.v.announcement} onChange={e => s.set('announcement', e.target.value)} hint="Shown at the top of the store. Leave empty to hide." /></Section>}</SettingsShell>;
}

function Checkout() {
  const s = useSettings('checkout');
  return <SettingsShell s={s} title="">{s.v && <>
    <Section title="Tax"><Switch checked={s.v.taxEnabled} onChange={v => s.set('taxEnabled', v)} label="Charge tax" />
      {s.v.taxEnabled && <div className="form-grid cols-3"><Input label="Label" value={s.v.taxLabel} onChange={e => s.set('taxLabel', e.target.value)} /><Input label="Rate (%)" type="number" min="0" max="100" value={s.v.taxRate} onChange={e => s.set('taxRate', Number(e.target.value))} /><Select label="Prices" value={s.v.taxInclusive ? 'in' : 'ex'} onChange={e => s.set('taxInclusive', e.target.value === 'in')} options={[{ value: 'in', label: 'Include tax' }, { value: 'ex', label: 'Exclude tax' }]} /></div>}</Section>
    <Section title="Delivery & limits"><div className="form-grid cols-2"><Input label="Delivery fee (₹)" type="number" min="0" value={s.v.deliveryFee} onChange={e => s.set('deliveryFee', Number(e.target.value))} hint="Use 0 for free digital delivery." /><Input label="Free delivery above (₹)" type="number" min="0" value={s.v.freeDeliveryAbove} onChange={e => s.set('freeDeliveryAbove', Number(e.target.value))} hint="0 disables this." /><Input label="Minimum order (₹)" type="number" min="0" value={s.v.minOrder} onChange={e => s.set('minOrder', Number(e.target.value))} /><Input label="Max quantity per item" type="number" min="1" value={s.v.maxQtyPerItem} onChange={e => s.set('maxQtyPerItem', Number(e.target.value))} /></div></Section>
    <Section title="Checkout options"><Switch checked={s.v.couponsEnabled} onChange={v => s.set('couponsEnabled', v)} label="Allow coupon codes" /><Switch checked={s.v.giftMessageEnabled} onChange={v => s.set('giftMessageEnabled', v)} label="Allow gift messages" /><Textarea label="Note shown at checkout" rows={3} value={s.v.termsNote} onChange={e => s.set('termsNote', e.target.value)} /></Section></>}</SettingsShell>;
}

function Homepage() {
  const s = useSettings('homepage');
  return <SettingsShell s={s} title="">{s.v && <Section title="Hero & newsletter" sub="Banners and section order are managed in Banners and Homepage sections."><Input label="Hero title" value={s.v.heroTitle} onChange={e => s.set('heroTitle', e.target.value)} /><Textarea label="Hero subtitle" rows={2} value={s.v.heroSubtitle} onChange={e => s.set('heroSubtitle', e.target.value)} /><Input label="Newsletter title" value={s.v.newsletterTitle} onChange={e => s.set('newsletterTitle', e.target.value)} /><Textarea label="Newsletter text" rows={2} value={s.v.newsletterText} onChange={e => s.set('newsletterText', e.target.value)} /></Section>}</SettingsShell>;
}

function Pages() {
  const s = useSettings('pages'); const faqs = s.get('faqs', []);
  return <SettingsShell s={s} title="">{s.v && <>
    {[['about', 'About us'], ['privacy', 'Privacy policy'], ['terms', 'Terms & conditions'], ['refund', 'Refund policy']].map(([k, l]) => <Section key={k} title={l} sub="Leave empty to show the default text. Separate paragraphs with a blank line."><Textarea aria-label={l} rows={7} value={s.v[k]} onChange={e => s.set(k, e.target.value)} /></Section>)}
    <Section title="FAQs" aside={<Button size="sm" variant="soft" icon={Plus} onClick={() => s.set('faqs', [...faqs, { q: '', a: '' }])}>Add question</Button>}>
      {!faqs.length && <p className="muted" style={{ margin: 0 }}>No custom FAQs. Default questions are shown.</p>}
      {faqs.map((f, i) => <div key={i} className="ad-faq"><Input aria-label="Question" placeholder="Question" value={f.q} onChange={e => s.set('faqs', faqs.map((x, j) => j === i ? { ...x, q: e.target.value } : x))} /><Textarea aria-label="Answer" rows={2} placeholder="Answer" value={f.a} onChange={e => s.set('faqs', faqs.map((x, j) => j === i ? { ...x, a: e.target.value } : x))} /><Button variant="ghost" size="sm" icon={Trash2} aria-label="Remove question" onClick={() => s.set('faqs', faqs.filter((_, j) => j !== i))} /></div>)}</Section></>}</SettingsShell>;
}

export default function WebsiteSettings() {
  const [tab, setTab] = useState('general'); const C = { general: General, checkout: Checkout, homepage: Homepage, pages: Pages }[tab];
  return <><PageHeader title="Website settings" sub="Store details, checkout rules and page content." /><Tabs value={tab} onChange={setTab} tabs={[{ value: 'general', label: 'General' }, { value: 'checkout', label: 'Checkout & tax' }, { value: 'homepage', label: 'Homepage text' }, { value: 'pages', label: 'Pages & FAQs' }]} /><div style={{ marginTop: 18 }}><C key={tab} /></div></>;
}
