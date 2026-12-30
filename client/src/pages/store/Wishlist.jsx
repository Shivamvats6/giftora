import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import api from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { EmptyState, ErrorState } from '../../components/ui';
import { useFetch, usePageTitle } from '../../components/store/hooks';
import { ProductGrid } from '../../components/store/ProductCard';
import { PageHead } from '../../components/store/Section';

export default function Wishlist() {
  usePageTitle('Wishlist', { noindex: true });
  const { wishIds, user } = useApp();
  const key = wishIds.join(',');
  // Public product endpoint is used for guests as well, so the same list works signed in or out.
  const { data, loading, error, reload } = useFetch(async () => {
    if (!wishIds.length) return [];
    const all = await Promise.all(wishIds.slice(0, 60).map(id => api.get(`/products/${id}`).then(r => r.data).catch(() => null)));
    return all.filter(Boolean);
  }, [key]);
  return <><PageHead title="Wishlist" subtitle={user ? 'Saved to your account' : 'Saved on this device. Sign in to keep it everywhere.'} />
    <div className="container">{error ? <ErrorState text={error} onRetry={reload} /> : !wishIds.length ? <EmptyState icon={Heart} title="Nothing saved yet" text="Tap the heart on any gift to keep it here." action={<Link to="/shop" className="btn btn-primary">Explore gifts</Link>} /> : <ProductGrid products={(data || []).filter(p => wishIds.includes(p._id))} loading={loading} n={wishIds.length} />}</div></>;
}
