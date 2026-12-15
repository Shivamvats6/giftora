import ResourcePage from '../../components/admin/ResourcePage';
import { Badge, Switch } from '../../components/ui';
const PLACEMENT = [['home-hero', 'Homepage hero'], ['home-promo', 'Homepage promo'], ['home-offer', 'Homepage offer'], ['shop-top', 'Shop page top']].map(([value, label]) => ({ value, label }));
const THEME = [['violet', 'Violet'], ['navy', 'Midnight navy'], ['orange', 'Warm orange']].map(([value, label]) => ({ value, label }));
export default function Banners() {
  return <ResourcePage cfg={{ title: 'Banners', sub: 'Hero and promotional banners shown on the storefront.', path: 'banners', noun: 'Banner', searchPlaceholder: 'Search banners', initial: {}, filters: [{ key: 'placement', label: 'All placements', options: PLACEMENT }],
    defaults: { title: '', subtitle: '', eyebrow: '', image: '', mobileImage: '', ctaText: 'Explore gifts', ctaLink: '/shop', placement: 'home-hero', theme: 'violet', sort: 0, active: true },
    columns: ({ toggle, mediaUrl }) => [
      { key: 'title', label: 'Banner', primary: true, render: r => <div className="row">{r.image ? <img className="ad-thumb wide" src={mediaUrl(r.image)} alt="" /> : <span className={`ad-thumb wide theme-${r.theme}`} />}<div style={{ minWidth: 0 }}><b>{r.title || 'Untitled'}</b><div className="muted truncate" style={{ fontSize: 12.5 }}>{r.subtitle}</div></div></div> },
      { key: 'placement', label: 'Placement', render: r => <Badge tone="neutral" plain>{PLACEMENT.find(p => p.value === r.placement)?.label || r.placement}</Badge> },
      { key: 'ctaLink', label: 'Link', render: r => <span className="num">{r.ctaLink}</span> },
      { key: 'sort', label: 'Order' },
      { key: 'active', label: 'Visible', stop: true, render: r => <Switch checked={r.active} onChange={() => toggle(r, 'active')} /> }],
    fields: [{ key: 'placement', label: 'Placement', type: 'select', options: PLACEMENT }, { key: 'theme', label: 'Colour theme', type: 'select', options: THEME, hint: 'Used when there is no image.' }, { key: 'eyebrow', label: 'Small heading' }, { key: 'title', label: 'Title', required: true },
      { key: 'subtitle', label: 'Description', type: 'textarea' }, { key: 'ctaText', label: 'Button text' }, { key: 'ctaLink', label: 'Button link', hint: 'For example /shop or /corporate.' },
      { key: 'image', label: 'Image', type: 'image', hint: 'Wide image, about 1600 × 700 px.' }, { key: 'mobileImage', label: 'Mobile image', type: 'image', hint: 'Optional. Square or portrait works best.' }, { key: 'sort', label: 'Display order', type: 'number' }, { key: 'active', label: 'Visible on the store', type: 'switch' }] }} />;
}
