import { Link } from 'react-router-dom';
import api, { mediaUrl } from '../../lib/api';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui';
import { PageHead } from '../../components/store/Section';
import { useFetch, usePageTitle } from '../../components/store/hooks';

export default function Brands() {
  usePageTitle('Brands', { description: 'All the brands available as gift cards and vouchers.' });
  const { data, loading, error, reload } = useFetch(() => api.get('/brands').then(r => r.data), []);
  return <><PageHead title="Brands" subtitle="Gift cards and rewards from names people trust." />
    <div className="container st-sec" style={{ marginTop: 0 }}>{error ? <ErrorState text={error} onRetry={reload} /> : loading ? <div className="st-brandgrid">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} h={132} r={20} />)}</div> : !data.length ? <EmptyState title="No brands yet" /> :
      <div className="st-brandgrid">{data.map(b => <Link key={b._id} to={`/brands/${b.slug}`} className="st-brandtile">{b.logo ? <img src={mediaUrl(b.logo)} alt={`${b.name} logo`} loading="lazy" /> : <span className="st-brand-mark lg">{b.name[0]}</span>}<b>{b.name}</b>{b.description && <small>{b.description}</small>}</Link>)}</div>}</div></>;
}
