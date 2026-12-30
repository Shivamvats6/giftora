import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, CreditCard, Gift, Headset, Plane, ShieldCheck, Star, Tag, Ticket, Users, Zap, Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import api, { errMsg, mediaUrl } from '../../lib/api';
import { Button, ErrorState, Input, useToast } from '../../components/ui';
import GiftCardArt from '../../components/store/GiftCardArt';
import ProductCard, { ProductSkeletons } from '../../components/store/ProductCard';
import { Rail, SectionHead } from '../../components/store/Section';
import Collections from '../../components/store/Collections';
import { usePageTitle } from '../../components/store/hooks';

const CAT_ICON = { gift: Gift, 'credit-card': CreditCard, plane: Plane, briefcase: Briefcase, users: Users, ticket: Ticket };
const WHY_ICON = { zap: Zap, shield: ShieldCheck, gift: Gift, headset: Headset };

function Hero({ banner, settings, products, brands }) {
  const title = banner?.title || settings.heroTitle; const sub = banner?.subtitle || settings.heroSubtitle;
  const img = banner?.image ? mediaUrl(banner.image) : '';
  const cards = (products.length ? products : brands).slice(0, 3);
  const mobImg = banner?.mobileImage ? mediaUrl(banner.mobileImage) : '';
  const words = String(title || '').split(' ').filter(Boolean);
  const heroRef = useRef(null);
  // Mobile only: copy drifts up and fades, art slides, as the page scrolls.
  useEffect(() => {
    const el = heroRef.current;
    if (!el || !window.matchMedia('(max-width: 899px) and (prefers-reduced-motion: no-preference)').matches) return undefined;
    let raf = 0;
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const y = Math.min(Math.max(window.scrollY, 0), 600); el.style.setProperty('--py', `${(y * 0.22).toFixed(1)}px`); el.style.setProperty('--fade', String(Math.max(0, 1 - y / 480).toFixed(2))); }); };
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', on); };
  }, []);
  return <section className="st-hero" ref={heroRef}>
    <div className={`st-hero-in ${img || mobImg ? 'has-img' : ''} ${mobImg ? 'has-mimg' : ''}`}>
      {(img || mobImg) && <div className="st-hero-bg" style={{ '--hero-img': `url(${img || mobImg})`, '--hero-img-m': `url(${mobImg || img})` }} aria-hidden="true" />}
      {mobImg && <div className="st-hero-fx" aria-hidden="true"><i className="fx-glow" />{[1, 2, 3, 4, 5, 6, 7].map(n => <i key={n} className={`fx-s fx-s${n}`} />)}</div>}
      <div className="container st-hero-grid">
      <div className="st-hero-copy">
        <span className="st-pill hz hz-0">{banner?.eyebrow || 'Premium digital gifting'}</span>
        <h1 aria-label={title}>{words.map((w, i) => <span key={i} className="hw" aria-hidden="true"><span style={{ '--i': i }}>{w}</span>{' '}</span>)}</h1><p className="hz hz-2">{sub}</p>
        <div className="row row-wrap hz hz-3 st-hero-cta" style={{ gap: 10 }}>
          <Link to={banner?.ctaLink || '/gift-cards'} className="btn btn-warm btn-lg">{banner?.ctaText || 'Explore gift cards'}<ArrowRight size={18} /></Link>
          <Link to="/corporate" className="btn btn-lg st-btn-glass">Corporate gifting</Link>
        </div>
        <ul className="st-hero-trust hz hz-4"><li><Zap size={16} />Delivered by email</li><li className="tr-div" aria-hidden="true" /><li><ShieldCheck size={16} />Verified payments</li></ul>
      </div>
      {!img && !mobImg && <div className="st-hero-art" aria-hidden="true">{cards.length ? cards.map((c, i) => <GiftCardArt key={c._id} className={`st-hero-card st-hc-${i}`} name={c.name} brand={c.brandName || c.name} type={c.type || 'gift-card'} />) : <GiftCardArt className="st-hero-card st-hc-0" brand={settings.siteName} />}</div>}
      </div>
    </div>
  </section>;
}

function PromoRow({ banners }) {
  if (!banners.length) return null;
  return <section className="container st-sec"><div className="st-promos">{banners.map(b => {
    const img = b.image ? mediaUrl(b.image) : '';
    if (img) return <Link key={b._id} to={b.ctaLink || '/shop'} className="st-promo st-promo-img"><img src={img} alt="" loading="lazy" />
      <div className="st-promo-txt">{b.eyebrow && <span className="st-pill">{b.eyebrow}</span>}<h3>{b.title}</h3>{b.subtitle && <p>{b.subtitle}</p>}</div>
      <span className="st-promo-chip">{b.ctaText || 'Explore'}<ArrowRight size={15} /></span></Link>;
    return <Link key={b._id} to={b.ctaLink || '/shop'} className={`st-promo st-promo-${b.theme || 'violet'}`}>
      <div>{b.eyebrow && <span className="st-pill">{b.eyebrow}</span>}<h3>{b.title}</h3>{b.subtitle && <p>{b.subtitle}</p>}</div>
      <span className="st-promo-cta">{b.ctaText || 'Explore'}<ArrowRight size={16} /></span></Link>; })}</div></section>;
}

function ProductSection({ s, list }) {
  if (!list?.length) return null;
  return <section className="container st-sec"><SectionHead title={s.title} subtitle={s.subtitle} to={s.ctaLink} cta={s.ctaText} /><Rail cols={4}>{list.slice(0, s.limit || 8).map(p => <ProductCard key={p._id} product={p} />)}</Rail></section>;
}

function Newsletter({ s, settings }) {
  const [email, setEmail] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(false); const [err, setErr] = useState('');
  const submit = async e => { e.preventDefault(); setBusy(true); setErr(''); try { await api.post('/newsletter', { email }); setDone(true); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } };
  return <section className="container st-sec"><div className="st-news"><div><h2>{s.title || settings.newsletterTitle}</h2><p>{s.subtitle || settings.newsletterText}</p></div>
    {done ? <div className="form-ok" role="status">You are subscribed. Watch your inbox for new offers.</div> : <form onSubmit={submit} className="st-news-form"><Input type="email" required placeholder="you@example.com" aria-label="Email address" value={email} onChange={e => setEmail(e.target.value)} /><Button type="submit" variant="warm" loading={busy} icon={Send}>Subscribe</Button>{err && <span className="error" role="alert">{err}</span>}</form>}</div></section>;
}

export default function Home() {
  const { store, settings, loading, storeError, refreshStore } = useApp();
  const { banners, categories, brands, sections } = store;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  usePageTitle(settings.seo?.metaTitle || `${settings.siteName} — ${settings.tagline || 'Gift cards and vouchers'}`, { description: settings.seo?.metaDescription, path: '/', jsonLd: [
    { '@context': 'https://schema.org', '@type': 'Organization', name: settings.siteName, url: origin, logo: settings.logo ? mediaUrl(settings.logo) : undefined, email: settings.supportEmail || undefined, telephone: settings.phone || undefined, sameAs: Object.values(settings.social || {}).filter(Boolean) },
    { '@context': 'https://schema.org', '@type': 'WebSite', name: settings.siteName, url: origin, potentialAction: { '@type': 'SearchAction', target: `${origin}/search?q={search_term_string}`, 'query-input': 'required name=search_term_string' } }] });
  const hero = banners.find(b => b.placement === 'home-hero');
  const promos = banners.filter(b => b.placement === 'home-promo' || b.placement === 'home-offer');
  const lists = { featured: store.featured.length ? store.featured : store.products.filter(p => p.featured), trending: store.trending, offers: store.offers, bestsellers: store.bestsellers };
  if (storeError && !store.products.length) return <div className="container" style={{ padding: '60px 0' }}><ErrorState title="We could not load the store" text="Check your connection and try again." onRetry={refreshStore} /></div>;
  return <>
    <Hero banner={hero} settings={settings} products={store.featured.length ? store.featured : store.products} brands={brands} />
    {loading && <section className="container st-sec"><Rail cols={4}><ProductSkeletons n={4} /></Rail></section>}
    <PromoRow banners={promos} />
    {sections.filter(s => s.visible !== false).sort((a, b) => a.sort - b.sort).map(s => {
      switch (s.type) {
        case 'categories': return <Collections key={s.key} title={s.title} subtitle={s.subtitle} categories={categories} products={store.products} />;
        case 'brands': return brands.length ? <section key={s.key} className="container st-sec"><SectionHead title={s.title} subtitle={s.subtitle} to={s.ctaLink} cta={s.ctaText} />
          <div className="st-bgrid">{brands.slice(0, 12).map(b => { const n = store.products.filter(p => p.brandName === b.name).length; return <Link key={b._id} to={`/brands/${b.slug}`} className="st-bt"><span className="st-bt-logo">{b.logo ? <img src={mediaUrl(b.logo)} alt={`${b.name} logo`} loading="lazy" /> : <span>{b.name.trim()[0]}</span>}</span><b>{b.name}</b><small>{n > 0 ? `${n} ${n === 1 ? 'gift' : 'gifts'}` : 'View gifts'}</small><ArrowRight size={16} className="st-bt-go" /></Link>; })}</div></section> : null;
        case 'featured': case 'trending': case 'offers': case 'bestsellers': return <ProductSection key={s.key} s={s} list={lists[s.type]} />;
        case 'corporate': return <section key={s.key} className="container st-sec"><div className="st-corp"><div><h2>{s.title}</h2><p>{s.subtitle}</p><Link to={s.ctaLink || '/corporate'} className="btn btn-warm btn-lg">{s.ctaText || 'Request a quote'}<ArrowRight size={18} /></Link></div>
          <ul><li><Users size={18} />Bulk orders for teams and clients</li><li><Star size={18} />Custom branding on request</li><li><Headset size={18} />A single point of contact</li></ul></div></section>;
        case 'why': return s.items?.length ? <section key={s.key} className="container st-sec"><SectionHead title={s.title} subtitle={s.subtitle} /><div className="st-why">{s.items.map((it, i) => { const I = WHY_ICON[it.icon] || Gift; return <div key={i} className="st-why-item"><span><I size={22} /></span><div><h3>{it.title}</h3><p>{it.text}</p></div></div>; })}</div></section> : null;
        case 'testimonials': return s.items?.length ? <section key={s.key} className="container st-sec"><SectionHead title={s.title} subtitle={s.subtitle} /><Rail cols={3}>{s.items.map((t, i) => <figure key={i} className="st-quote"><div className="st-stars" aria-label={`${t.rating || 5} out of 5`}>{Array.from({ length: Math.round(t.rating || 5) }, (_, k) => <Star key={k} size={15} fill="currentColor" />)}</div><blockquote>{t.text}</blockquote><figcaption><b>{t.name}</b>{t.role && <span>{t.role}</span>}</figcaption></figure>)}</Rail></section> : null;
        case 'newsletter': return <Newsletter key={s.key} s={s} settings={settings} />;
        default: return null;
      }
    })}
    {!loading && !sections.length && store.products.length > 0 && <section className="container st-sec"><SectionHead title="Popular gifts" to="/shop" cta="Shop all" /><Rail cols={4}>{store.products.slice(0, 8).map(p => <ProductCard key={p._id} product={p} />)}</Rail></section>}
  </>;
}
