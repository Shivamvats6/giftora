import ResourcePage from '../../components/admin/ResourcePage';
import { Switch } from '../../components/ui';
const ICONS = ['gift', 'credit-card', 'plane', 'briefcase', 'users', 'ticket', 'heart', 'shopping-bag', 'utensils', 'smartphone'].map(v => ({ value: v, label: v }));
export default function Categories() {
  return <ResourcePage cfg={{ title: 'Categories', sub: 'Group products so customers can browse them.', path: 'categories', noun: 'Category', searchPlaceholder: 'Search categories',
    defaults: { name: '', description: '', icon: 'gift', image: '', sort: 0, active: true, seoTitle: '', seoDescription: '' },
    columns: ({ toggle, mediaUrl }) => [
      { key: 'name', label: 'Category', primary: true, render: r => <div className="row">{r.image ? <img className="ad-thumb" src={mediaUrl(r.image)} alt="" /> : <span className="ad-thumb ph" />}<div><b>{r.name}</b><div className="muted" style={{ fontSize: 12.5 }}>/{r.slug}</div></div></div> },
      { key: 'description', label: 'Description', render: r => <span className="muted">{r.description || '—'}</span> },
      { key: 'sort', label: 'Order' },
      { key: 'active', label: 'Visible', stop: true, render: r => <Switch checked={r.active} onChange={() => toggle(r, 'active')} /> }],
    fields: [{ key: 'name', label: 'Name', required: true }, { key: 'icon', label: 'Icon', type: 'select', options: ICONS }, { key: 'description', label: 'Description', type: 'textarea' }, { key: 'image', label: 'Image', type: 'image' },
      { key: 'sort', label: 'Display order', type: 'number', hint: 'Lower numbers appear first.' }, { key: 'active', label: 'Visible on the store', type: 'switch' }, { key: 'seoTitle', label: 'SEO title' }, { key: 'seoDescription', label: 'SEO description' }] }} />;
}
