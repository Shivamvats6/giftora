import { useRef, useState } from 'react';
import { ArrowRight, BadgeCheck, Building2, CalendarHeart, CheckCircle2, ChevronDown, Mail, MessageCircle, PartyPopper, Phone, Send, ShieldCheck, Sparkles, Users, Zap } from 'lucide-react';
import api, { errMsg, mediaUrl } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { Button, Input, Select, Textarea } from '../../components/ui';
import { usePageTitle } from '../../components/store/hooks';

const USES = [
  [Users, 'Employee rewards', 'Work anniversaries, performance wins and joining kits, sent the moment you decide.', 'violet'],
  [Building2, 'Client thank-yous', 'Say thanks to partners and customers with a gift they choose for themselves.', 'ink'],
  [PartyPopper, 'Events and incentives', 'Sales contests, conferences and campaigns with rewards that arrive instantly.', 'amber'],
  [CalendarHeart, 'Festive gifting', 'Diwali, New Year and every season in between, for ten people or ten thousand.', 'orchid'],
];
const STEPS = [
  ['Tell us what you need', 'Share the occasion, the number of gifts and your budget per person.'],
  ['Get a tailored quote', 'We suggest brands and denominations that fit, with clear pricing.'],
  ['Confirm and pay', 'Approve the quote and pay. We prepare invoices with your company details.'],
  ['Gifts go out by email', 'Each recipient gets their gift digitally, on the date you choose.'],
];
const PERKS = [[Zap, 'Digital delivery', 'No shipping, no waiting. Gifts reach inboxes by email.'], [BadgeCheck, 'Proper invoicing', 'Billed to your company with the details you share.'], [ShieldCheck, 'Verified payments', 'Every payment is confirmed before gifts are released.'], [Sparkles, 'A person for your account', 'One contact who knows your order from start to finish.']];
const FAQ = [
  ['How many gifts can I order?', 'Any quantity. Small team rewards and large campaigns follow the same simple process. Pick the closest range in the form and we will take it from there.'],
  ['Can I choose the brands?', 'Yes. Tell us which brands your people like, or let us suggest a mix across shopping, food, travel and entertainment.'],
  ['How are the gifts delivered?', 'By email. Each recipient receives their gift digitally, so there is nothing to ship.'],
  ['Do you provide an invoice?', 'Yes. Add your company name and details in the request and we will prepare the paperwork with your quote.'],
  ['How fast will I hear back?', 'We reply to every request by email or phone. Add a phone number if you want a call.'],
];

function Monogram({ b }) { return <span className="co-mono">{(b.name || '?').slice(0, 1)}</span>; }

export default function Corporate() {
  usePageTitle('Corporate gifting and bulk orders', { description: 'Bulk gift cards for employees, clients and events. Custom branding, volume pricing and dedicated support. Request a quote.' });
  const { user, store, settings: s } = useApp();
  const quote = useRef(null);
  const [f, setF] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '', company: '', quantity: '', budget: '', message: '', website: '' });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [ref, setRef] = useState('');
  const submit = async e => { e.preventDefault(); setBusy(true); setErr(''); try { const { data } = await api.post('/enquiries', { ...f, source: 'corporate' }); setRef(data.reference || 'sent'); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } };
  const goQuote = () => quote.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const brands = (store.brands || []).slice(0, 14);
  const wa = s.whatsappChat ? `https://wa.me/${String(s.whatsappChat).replace(/\D/g, '')}` : '';

  return <div className="co">
    <section className="co-hero">
      <div className="co-hero-in container">
        <div className="co-copy">
          <span className="co-pill"><Building2 size={14} />Corporate gifting</span>
          <h1>Gifts your team will actually use.</h1>
          <p>Reward employees, thank clients and run incentive campaigns with digital gifts from brands people already love. Delivered by email, billed to your company.</p>
          <div className="co-cta">
            <button type="button" className="co-btn co-btn-primary" onClick={goQuote}>Request a quote<ArrowRight size={17} /></button>
            {wa ? <a className="co-btn co-btn-ghost" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} />Chat on WhatsApp</a> : s.phone ? <a className="co-btn co-btn-ghost" href={`tel:${s.phone}`}><Phone size={17} />Call us</a> : null}
          </div>
          <ul className="co-trust"><li><Zap size={16} />Delivered by email</li><li><BadgeCheck size={16} />Company invoicing</li><li><ShieldCheck size={16} />Verified payments</li></ul>
        </div>
        <div className="co-wall" aria-hidden="true">
          {(brands.length ? brands.slice(0, 6) : [{ name: 'Gift' }, { name: 'Travel' }, { name: 'Food' }, { name: 'Shop' }, { name: 'Play' }, { name: 'Learn' }]).map((b, i) => <div key={b._id || i} className={`co-tile co-tile-${i + 1}`}>{b.logo ? <img src={mediaUrl(b.logo)} alt="" loading="lazy" /> : <Monogram b={b} />}<small>{b.name}</small></div>)}
        </div>
      </div>
    </section>

    <section className="container co-sec">
      <header className="co-head"><h2>One platform for every occasion</h2><p>Whatever the reason to give, the process stays the same: simple for you, thoughtful for them.</p></header>
      <div className="co-uses">{USES.map(([I, t, d, tone]) => <article key={t} className={`co-use co-${tone}`}><span className="co-use-ico"><I size={22} /></span><h3>{t}</h3><p>{d}</p></article>)}</div>
    </section>

    <section className="co-band">
      <div className="container co-sec co-sec-flush">
        <header className="co-head co-head-light"><h2>From request to inbox in four steps</h2><p>You stay in control at every stage.</p></header>
        <ol className="co-steps">{STEPS.map(([t, d], i) => <li key={t}><span className="co-step-n">{i + 1}</span><h3>{t}</h3><p>{d}</p></li>)}</ol>
      </div>
    </section>

    {brands.length > 0 && <section className="container co-sec">
      <header className="co-head"><h2>Brands your people will recognise</h2><p>Mix and match across categories so everyone finds something they want.</p></header>
      <div className="co-brands">{brands.map(b => <div key={b._id} className="co-brand">{b.logo ? <img src={mediaUrl(b.logo)} alt={b.name} loading="lazy" /> : <><Monogram b={b} /><b>{b.name}</b></>}</div>)}</div>
    </section>}

    <section className="container co-sec co-perks-sec">
      <div className="co-perks">{PERKS.map(([I, t, d]) => <div key={t} className="co-perk"><span><I size={20} /></span><div><b>{t}</b><p>{d}</p></div></div>)}</div>
    </section>

    <section className="container co-sec" id="quote" ref={quote}>
      <div className="co-quote">
        <aside className="co-quote-side">
          <h2>Tell us what you are planning</h2>
          <p>A few details are enough. We will come back with brands, denominations and pricing that fit your budget.</p>
          <ul>{['Reply by email or phone', 'Suggestions matched to your budget', 'Invoice with your company details'].map(x => <li key={x}><CheckCircle2 size={18} />{x}</li>)}</ul>
          <div className="co-contact">
            {s.supportEmail && <a href={`mailto:${s.supportEmail}`}><Mail size={17} />{s.supportEmail}</a>}
            {s.phone && <a href={`tel:${s.phone}`}><Phone size={17} />{s.phone}</a>}
          </div>
        </aside>
        {ref ? <div className="co-form co-done"><span className="st-done-ico"><CheckCircle2 size={34} /></span><h3>Quote request sent</h3><p className="muted">Reference <b className="num">{ref}</b>. We will contact {f.email} soon.</p></div>
          : <form className="co-form stack" onSubmit={submit}><h3>Request a quote</h3>{err && <div className="form-error" role="alert">{err}</div>}
            <div className="form-grid cols-2"><Input label="Your name" required value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /><Input label="Work email" type="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /><Input label="Phone" type="tel" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /><Input label="Company" required value={f.company} onChange={e => setF({ ...f, company: e.target.value })} />
              <Select label="Number of gifts" value={f.quantity} onChange={e => setF({ ...f, quantity: e.target.value })} placeholder="Select" options={['Under 50', '50–200', '200–1,000', '1,000+']} /><Select label="Budget per gift" value={f.budget} onChange={e => setF({ ...f, budget: e.target.value })} placeholder="Select" options={['Under ₹500', '₹500–₹2,000', '₹2,000–₹10,000', '₹10,000+']} /></div>
            <Textarea label="What are you planning?" required minLength={5} value={f.message} onChange={e => setF({ ...f, message: e.target.value })} placeholder="Occasion, brands you prefer, delivery date" />
            <input value={f.website} onChange={e => setF({ ...f, website: e.target.value })} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: '-9999px', opacity: 0 }} />
            <Button type="submit" size="lg" icon={Send} loading={busy}>Request a quote</Button></form>}
      </div>
    </section>

    <section className="container co-sec co-faq-sec">
      <header className="co-head"><h2>Questions, answered</h2></header>
      <div className="co-faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}<ChevronDown size={18} /></summary><p>{a}</p></details>)}</div>
    </section>
  </div>;
}
