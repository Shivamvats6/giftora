import ResourcePage from '../../components/admin/ResourcePage';
import { Switch, Badge } from '../../components/ui';
export default function Brands() {
  return <ResourcePage cfg={{ title: 'Brands', sub: 'Brands appear on the homepage and the brands page.', path: 'brands', noun: 'Brand', searchPlaceholder: 'Search brands',
    defaults: { name: '', logo: '', description: '', website: '', featured: false, active: true, sort: 0 },
    columns: ({ toggle, mediaUrl }) => [
      { key: 'name', label: 'Brand', primary: true, render: r => <div className="row">{r.logo ? <img className="ad-thumb contain" src={mediaUrl(r.logo)} alt="" /> : <span className="ad-thumb ph">{r.name[0]}</span>}<div><b>{r.name}</b><div className="muted" style={{ fontSize: 12.5 }}>{r.website || `/${r.slug}`}</div></div></div> },
      { key: 'featured', label: 'Featured', stop: true, render: r => <Switch checked={r.featured} onChange={() => toggle(r, 'featured')} /> },
      { key: 'active', label: 'Status', stop: true, render: r => <Switch checked={r.active} onChange={() => toggle(r, 'active')} /> }],
    fields: [{ key: 'name', label: 'Name', required: true }, { key: 'website', label: 'Website' }, { key: 'logo', label: 'Logo', type: 'image' }, { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'sort', label: 'Display order', type: 'number' }, { key: 'featured', label: 'Featured on homepage', type: 'switch' }, { key: 'active', label: 'Visible on the store', type: 'switch' }] }} />;
}
