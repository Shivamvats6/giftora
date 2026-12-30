import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, Minus, Plus, ShieldCheck, ShoppingBag, Zap } from 'lucide-react';
import api from '../../lib/api';
import { mediaUrl } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { money, productPrice, TYPE_LABEL } from '../../lib/format';
import { Button, ErrorState, Skeleton, Tabs, useToast } from '../../components/ui';
import { useFetch, usePageTitle } from '../../components/store/hooks';
import { getOptions, firstAvailable } from '../../components/store/pricing';
import GiftCardArt from '../../components/store/GiftCardArt';
import { ProductGrid } from '../../components/store/ProductCard';
import { SectionHead } from '../../components/store/Section';

export default function ProductDetail() {
  const { id } = useParams(); const nav = useNavigate(); const toast = useToast();
  const { addToCart, toggleWishlist, isWishlisted, settings } = useApp();
  const { data: p, loading, error, reload } = useFetch(() => api.get(`/products/${id}`).then(r => r.data), [id]);
  const [denom, setDenom] = useState(null); const [qty, setQty] = useState(1); const [tab, setTab] = useState('redeem'); const [img, setImg] = useState(0);
  const lowPrice = p ? (() => { const v = (p.variants?.filter(x => x.active !== false).map(x => x.value) || []).concat(p.denominations || []).filter(Boolean); return Math.round((v.length ? Math.min(...v) : p.price || 0) * (1 - (p.discount || 0) / 100) * 100) / 100; })() : 0;
  usePageTitle(p ? (p.seoTitle || `${p.name} — buy online`) : '', p ? { description: p.seoDescription || p.shortDescription || p.description || `Buy ${p.name} online. ${p.delivery || 'Digital delivery'}.`, image: p.image ? mediaUrl(p.image) : undefined, type: 'product', path: `/product/${p.slug || p._id}`, jsonLd: { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: String(p.description || p.shortDescription || '').slice(0, 500) || undefined, image: p.image ? [mediaUrl(p.image)] : undefined, sku: String(p.slug || p._id), category: p.categoryName, brand: p.brandName ? { '@type': 'Brand', name: p.brandName } : undefined, offers: lowPrice ? { '@type': 'Offer', priceCurrency: 'INR', price: String(lowPrice), availability: p.stock === 0 ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock', url: `${window.location.origin}/product/${p.slug || p._id}` } : undefined } } : {});
  if (loading) return <div className="container st-pd"><Skeleton h={320} r={24} /><div className="stack"><Skeleton h={34} w="70%" /><Skeleton h={20} w="40%" /><Skeleton h={120} /></div></div>;
  if (error) return <div className="container"><ErrorState title="We could not load this gift" text={error} onRetry={reload} /></div>;
  const opts = getOptions(p); const d = denom ?? firstAvailable(p); const cur = opts.find(o => o.value === d);
  const unit = productPrice(p, d); const max = settings.checkout?.maxQtyPerItem || 10; const on = isWishlisted(p._id); const soldOut = p.stock <= 0 || cur?.soldOut;
  const gallery = [p.image, ...(p.images || [])].filter((x, i, a) => x && a.indexOf(x) === i);
  const add = () => { addToCart(p, d, qty); toast.success('Added to cart'); };
  const tabs = [p.howToRedeem && { value: 'redeem', label: 'How to redeem' }, { value: 'about', label: 'About' }, (p.terms || p.validity) && { value: 'terms', label: 'Terms' }].filter(Boolean);
  const t = tabs.find(x => x.value === tab) ? tab : tabs[0].value;
  return <div className="container st-pd">
    <div className="st-pd-media">
      <div className="st-pd-hero">{gallery[img] ? <img src={mediaUrl(gallery[img])} alt={p.name} /> : <GiftCardArt large name={p.name} brand={p.brandName} type={p.type} discount={p.discount} />}</div>
      {gallery.length > 1 && <div className="st-pd-thumbs">{gallery.map((g, i) => <button key={g} className={i === img ? 'on' : ''} onClick={() => setImg(i)} aria-label={`Image ${i + 1}`}><img src={mediaUrl(g)} alt={`${p.name} image ${i + 1}`} /></button>)}</div>}
    </div>
    <div className="st-pd-info">
      <nav className="st-crumb" aria-label="Breadcrumb"><Link to="/shop">Shop</Link>{p.categoryName && <><span>/</span><Link to={`/shop?category=${encodeURIComponent(p.categoryName)}`}>{p.categoryName}</Link></>}</nav>
      <span className="badge plain badge-neutral">{TYPE_LABEL[p.type]}</span>
      <h1>{p.name}</h1>
      {p.brandName && <Link to={`/shop?brand=${encodeURIComponent(p.brandName)}`} className="st-link">{p.brandName}</Link>}
      {p.shortDescription && <p className="muted">{p.shortDescription}</p>}
      <div className="st-pd-price"><b className="num">{money(unit * qty)}</b>{p.discount > 0 && <><s className="num muted">{money(d * qty)}</s><span className="badge badge-orange plain">{p.discount}% off</span></>}</div>
      <fieldset className="st-opts"><legend>Choose an amount</legend><div>{opts.map(o => <button key={o.value} type="button" disabled={o.soldOut} className={`st-opt ${o.value === d ? 'on' : ''}`} aria-pressed={o.value === d} onClick={() => setDenom(o.value)}>{o.label}{o.soldOut && <small>Sold out</small>}</button>)}</div></fieldset>
      <div className="st-pd-actions">
        <div className="st-qty" aria-label="Quantity"><button onClick={() => setQty(q => Math.max(1, q - 1))} aria-label="Decrease"><Minus size={16} /></button><b className="num">{qty}</b><button onClick={() => setQty(q => Math.min(max, q + 1))} aria-label="Increase"><Plus size={16} /></button></div>
        <Button size="lg" variant="outline" icon={ShoppingBag} onClick={add} disabled={soldOut}>Add to cart</Button>
        <Button size="lg" icon={Zap} disabled={soldOut} onClick={() => { addToCart(p, d, qty); nav('/checkout'); }}>{soldOut ? 'Sold out' : 'Buy now'}</Button>
        <Button size="lg" variant="soft" icon={Heart} className={on ? 'st-wish-on' : ''} onClick={async () => toast.info(await toggleWishlist(p) ? 'Saved to wishlist' : 'Removed from wishlist')} aria-pressed={on} aria-label="Wishlist" />
      </div>
      <ul className="st-assure"><li><Zap size={16} />{p.delivery || 'Digital delivery'}</li><li><ShieldCheck size={16} />Secure, server-verified payment</li></ul>
      <div className="st-pd-tabs"><Tabs line tabs={tabs} value={t} onChange={setTab} />
        <div className="st-prose" style={{ paddingTop: 16 }}>
          {t === 'redeem' && <p>{p.howToRedeem}</p>}
          {t === 'about' && <p>{p.description || 'Delivered by email after your payment is confirmed.'}</p>}
          {t === 'terms' && <>{p.validity && <p><b>Validity:</b> {p.validity}</p>}{p.terms && <p>{p.terms}</p>}</>}
        </div></div>
    </div>
    {p.related?.length > 0 && <section className="st-pd-related"><SectionHead title="You might also like" /><ProductGrid products={p.related.slice(0, 4)} /></section>}
    <div className="st-sticky-bar"><div><small>Total</small><b className="num">{money(unit * qty)}</b></div><Button onClick={add} disabled={soldOut} icon={ShoppingBag}>Add to cart</Button></div>
  </div>;
}
