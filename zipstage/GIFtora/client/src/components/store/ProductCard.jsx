import { Link } from 'react-router-dom';
import { Heart, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../ui';
import { mediaUrl } from '../../lib/api';
import { money, productPrice } from '../../lib/format';
import { firstAvailable, fromPrice, minDenom } from './pricing';
import GiftCardArt from './GiftCardArt';

export default function ProductCard({ product: p }) {
  const { toggleWishlist, isWishlisted, addToCart } = useApp();
  const toast = useToast();
  const to = `/product/${p.slug || p._id}`;
  const on = isWishlisted(p._id);
  const soldOut = p.stock <= 0;
  return <article className="st-pc">
    <Link to={to} className="st-pc-art" aria-label={p.name}>
      {p.image ? <img src={mediaUrl(p.image)} alt={p.name} loading="lazy" /> : <GiftCardArt name={p.name} brand={p.brandName} type={p.type} discount={p.discount} />}
      {p.image && p.discount > 0 && <span className="st-pc-off">{p.discount}% off</span>}
    </Link>
    <button className={`st-pc-heart ${on ? 'on' : ''}`} aria-pressed={on} aria-label={on ? 'Remove from wishlist' : 'Add to wishlist'} onClick={async () => toast.info(await toggleWishlist(p) ? 'Saved to wishlist' : 'Removed from wishlist')}><Heart size={18} fill={on ? 'currentColor' : 'none'} /></button>
    <div className="st-pc-body">
      <span className="st-pc-brand">{p.brandName || 'GIFtora'}</span>
      <Link to={to} className="st-pc-name">{p.name}</Link>
      <div className="st-pc-foot">
        <div className="st-price"><small>from</small><b className="num">{money(fromPrice(p))}</b>{p.discount > 0 && <s className="num">{money(minDenom(p))}</s>}</div>
        <button className="st-pc-add" disabled={soldOut} aria-label={`Add ${p.name} to cart`} onClick={() => { addToCart(p, firstAvailable(p), 1); toast.success(`${p.name} added to cart`); }}><Plus size={18} /></button>
      </div>
    </div>
  </article>;
}

export const ProductSkeletons = ({ n = 4 }) => <>{Array.from({ length: n }, (_, i) => <div key={i} className="st-pc"><div className="skeleton" style={{ aspectRatio: '1.586', borderRadius: 16 }} /><div style={{ padding: '12px 4px', display: 'grid', gap: 8 }}><div className="skeleton" style={{ width: '40%', height: 11 }} /><div className="skeleton" style={{ width: '80%' }} /><div className="skeleton" style={{ width: '35%' }} /></div></div>)}</>;

export const ProductGrid = ({ products, loading, n = 8 }) => <div className="st-grid">{loading ? <ProductSkeletons n={n} /> : products.map(p => <ProductCard key={p._id} product={p} />)}</div>;
export { productPrice };
