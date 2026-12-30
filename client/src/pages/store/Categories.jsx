import { Link } from 'react-router-dom';
import { Briefcase, CreditCard, Gift, Plane, Tag, Ticket, Users, ArrowUpRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import api from '../../lib/api';
import { mediaUrl } from '../../lib/api';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui';
import { PageHead } from '../../components/store/Section';
import { useFetch, usePageTitle } from '../../components/store/hooks';

const ICON = { gift: Gift, 'credit-card': CreditCard, plane: Plane, briefcase: Briefcase, users: Users, ticket: Ticket };
export default function Categories() {
  usePageTitle('Gift categories', { description: 'Explore gift cards and vouchers by category: shopping, food, travel, entertainment and more.' });
  const { data, loading, error, reload } = useFetch(() => api.get('/categories').then(r => r.data), []);
  return <><PageHead title="Categories" subtitle="Find the right kind of gift." />
    <div className="container st-sec" style={{ marginTop: 0 }}>{error ? <ErrorState text={error} onRetry={reload} /> : loading ? <div className="st-cats big">{[0, 1, 2, 3].map(i => <Skeleton key={i} h={110} r={20} />)}</div> : !data.length ? <EmptyState title="No categories yet" /> :
      <div className="st-cats big">{data.map(c => { const I = ICON[c.icon] || Tag; return <Link key={c._id} to={`/categories/${c.slug}`} className="st-cat big" style={c.image ? { backgroundImage: `linear-gradient(90deg, rgba(23,19,41,.8), rgba(23,19,41,.3)), url(${mediaUrl(c.image)})`, color: '#fff' } : undefined}>
        <span className="st-cat-ico"><I size={24} /></span><span><b>{c.name}</b><small>{c.description || 'Explore collection'}</small><em>{c.productCount} {c.productCount === 1 ? 'gift' : 'gifts'}</em></span><ArrowUpRight className="st-cat-go" size={18} /></Link>; })}</div>}</div></>;
}
