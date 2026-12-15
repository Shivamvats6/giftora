import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Briefcase, CreditCard, Gift, Plane, Tag, Ticket, Users } from 'lucide-react';
import { mediaUrl } from '../../lib/api';
import { money } from '../../lib/format';
import { fromPrice } from './pricing';
import GiftCardArt from './GiftCardArt';

const ICON = { gift: Gift, 'credit-card': CreditCard, plane: Plane, briefcase: Briefcase, users: Users, ticket: Ticket };
const TONES = ['violet', 'ink', 'amber', 'orchid'];
const STACK_GAP = 48;

function stats(c, products) {
  const list = products.filter(p => (p.category && String(p.category) === String(c._id)) || (p.categoryName && p.categoryName === c.name));
  const brands = [...new Set(list.map(p => p.brandName).filter(Boolean))];
  return { list, brands, from: list.length ? Math.min(...list.map(fromPrice)) : 0 };
}
const Pic = ({ p, className, fallbackName }) => p?.image ? <img className={className} src={mediaUrl(p.image)} alt="" loading="lazy" /> : <GiftCardArt className={className} name={p?.name || fallbackName} brand={p?.brandName || fallbackName} type={p?.type} />;

function Card({ d, index, mobile }) {
  const { c, s, tone, Icon } = d; const img = c.image ? mediaUrl(c.image) : ''; const [a, b] = s.list;
  return <Link to={`/categories/${c.slug}`} className={`lx-card lx-${tone} ${img ? 'has-img' : ''}`} style={{ '--i': index }} aria-label={`Browse ${c.name}`}>
    <span className="lx-glow" />
    {img ? <img className="lx-cover" src={img} alt="" loading="lazy" /> : <div className="lx-art" aria-hidden="true">{b && <Pic p={b} className="lx-pic lx-pic-b" />}<Pic p={a} className="lx-pic lx-pic-a" fallbackName={c.name} /></div>}
    <span className="lx-chip"><Icon size={15} />{c.name}</span>
    <span className="lx-go"><ArrowUpRight size={20} /></span>
    <div className="lx-foot">
      {mobile && <p>{c.description || `${c.name} from brands people love.`}</p>}
      <div className="lx-foot-row"><span>{s.from > 0 ? <><small>From</small><b className="num">{money(s.from)}</b></> : <b>Explore</b>}</span><span className="lx-meta">{s.list.length > 0 && `${s.list.length} ${s.list.length === 1 ? 'gift' : 'gifts'}`}{s.brands.length > 0 && ` · ${s.brands.length} ${s.brands.length === 1 ? 'brand' : 'brands'}`}</span></div>
    </div>
  </Link>;
}

/** Dark editorial band. Desktop: names on the left follow the stacked cards on the right. Phones: swipeable cards. */
export default function Collections({ title, subtitle, categories, products }) {
  const data = useMemo(() => categories.map((c, i) => ({ c, s: stats(c, products), tone: TONES[i % TONES.length], Icon: ICON[c.icon] || Tag })), [categories, products]);
  const [active, setActive] = useState(0); const list = useRef(null); const track = useRef(null); const items = useRef([]);
  useEffect(() => {
    const desktop = () => window.matchMedia('(min-width: 960px)').matches; let raf = 0;
    const calc = () => {
      raf = 0; const el = list.current; if (!el || !desktop() || !items.current[0]) return;
      const H = items.current[0].offsetHeight, top = el.getBoundingClientRect().top, stick = 112 + H * 0.45;
      let idx = 0; data.forEach((_, i) => { if (top + i * (H + STACK_GAP) <= stick) idx = i; }); setActive(idx);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on); on();
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, [data.length]);
  const onSwipe = () => { const t = track.current; if (!t || !t.children[0]) return; const w = t.children[0].offsetWidth + 14; setActive(Math.min(data.length - 1, Math.max(0, Math.round(t.scrollLeft / w)))); };
  const jump = i => { const el = items.current[i]; if (!el) return; const H = items.current[0].offsetHeight; const y = list.current.getBoundingClientRect().top + window.scrollY + i * (H + STACK_GAP) - 112 - H * 0.45 + 4; window.scrollTo({ top: y, behavior: 'smooth' }); };
  if (!data.length) return null;
  const cur = data[Math.min(active, data.length - 1)];
  return <section className="lx-band" aria-label={title}>
    <div className="container lx-in">
      <header className="lx-head"><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</header>

      <div className="lx-desktop">
        <aside className="lx-side"><div className="lx-side-in">
          <div key={cur.c._id} className="lx-copy" aria-live="polite">
            <h3>{cur.c.name}</h3>
            <p>{cur.c.description || `Explore ${cur.c.name.toLowerCase()} from brands people love, delivered instantly by email.`}</p>
            <dl className="lx-facts">
              {cur.s.list.length > 0 && <div><dt>Gifts</dt><dd>{cur.s.list.length}</dd></div>}
              {cur.s.from > 0 && <div><dt>From</dt><dd className="num">{money(cur.s.from)}</dd></div>}
              {cur.s.brands.length > 0 && <div><dt>Brands</dt><dd>{cur.s.brands.length}</dd></div>}
            </dl>
            {cur.s.brands.length > 0 && <div className="lx-brands">{cur.s.brands.slice(0, 4).map(b => <span key={b}>{b}</span>)}</div>}
            <Link to={`/categories/${cur.c.slug}`} className="lx-cta">Browse {cur.c.name}<span><ArrowRight size={18} /></span></Link>
          </div>
          <ol className="lx-index" aria-label="Collections">{data.map((d, i) => <li key={d.c._id}><button type="button" className={i === active ? 'on' : ''} onClick={() => jump(i)}>{d.c.name}</button></li>)}</ol>
        </div></aside>
        <div className="lx-list" ref={list}>{data.map((d, i) => <div key={d.c._id} className="lx-item" ref={n => { items.current[i] = n; }} style={{ '--i': i }}><Card d={d} index={i} /></div>)}</div>
      </div>

      <div className="lx-mobile">
        <div className="lx-track" ref={track} onScroll={onSwipe}>{data.map((d, i) => <div key={d.c._id} className="lx-slide"><Card d={d} index={i} mobile /></div>)}</div>
        <div className="lx-dots" aria-hidden="true">{data.map((d, i) => <i key={d.c._id} className={i === active ? 'on' : ''} />)}</div>
      </div>
    </div>
  </section>;
}
