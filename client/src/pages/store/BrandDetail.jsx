import { Link, useParams } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import api, { mediaUrl } from '../../lib/api';
import { EmptyState, ErrorState } from '../../components/ui';
import { ProductGrid } from '../../components/store/ProductCard';
import { useFetch, usePageTitle } from '../../components/store/hooks';

export default function BrandDetail() {
  const { slug } = useParams();
  const { data: b, loading, error, reload } = useFetch(() => api.get(`/brands/${slug}`).then(r => r.data), [slug]);
  usePageTitle(b ? `${b.name} gift cards and vouchers` : '', { description: b ? (b.description || `Buy ${b.name} gift cards and vouchers online with instant digital delivery.`) : undefined, image: b?.logo ? mediaUrl(b.logo) : undefined });
  if (error) return <div className="container" style={{ padding: '48px 0' }}><ErrorState title="Brand not found" text={error} onRetry={reload} /></div>;
  return <><div className="st-pagehead"><div className="container st-brandhead">{b?.logo ? <img src={mediaUrl(b.logo)} alt={`${b.name} logo`} /> : <span className="st-brand-mark lg">{b?.name?.[0] || ''}</span>}<div><h1>{b?.name || 'Brand'}</h1>{b?.description && <p>{b.description}</p>}{b?.website && <a href={b.website} target="_blank" rel="noopener noreferrer" className="st-seelink">Visit website<ExternalLink size={15} /></a>}</div></div></div>
    <div className="container st-sec" style={{ marginTop: 0 }}>{!loading && !b.products.length ? <EmptyState title="Nothing from this brand yet" text="Check back soon or browse everything we have." action={<Link to="/shop" className="btn btn-primary">Browse all gifts</Link>} /> : <ProductGrid products={b?.products || []} loading={loading} />}</div></>;
}
