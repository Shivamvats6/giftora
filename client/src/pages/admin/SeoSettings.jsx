import { ImageUpload, Input, Select, Textarea } from '../../components/ui';
import { Section, SettingsShell, useSettings } from '../../components/admin/kit';
export default function SeoSettings() {
  const s = useSettings('seo');
  return <SettingsShell s={s} title="SEO" sub="How your store appears in search results and when shared.">{s.v && <>
    <Section title="Search appearance"><Input label="Meta title" value={s.v.metaTitle} onChange={e => s.set('metaTitle', e.target.value)} hint={`${(s.v.metaTitle || '').length} characters. Aim for under 60.`} /><Textarea label="Meta description" rows={3} value={s.v.metaDescription} onChange={e => s.set('metaDescription', e.target.value)} hint={`${(s.v.metaDescription || '').length} characters. Aim for under 160.`} /><Input label="Keywords" value={s.v.keywords} onChange={e => s.set('keywords', e.target.value)} hint="Comma separated." />
      <div className="ad-serp"><b>{s.v.metaTitle || 'Page title'}</b><span>{location.origin}</span><p>{s.v.metaDescription || 'Your description appears here.'}</p></div></Section>
    <Section title="Sharing & indexing"><ImageUpload label="Social share image" value={s.v.ogImage} onChange={v => s.set('ogImage', v)} hint="1200×630 works best." /><Select label="Search engines" value={s.v.robots} onChange={e => s.set('robots', e.target.value)} options={[{ value: 'index,follow', label: 'Allow indexing' }, { value: 'noindex,nofollow', label: 'Hide from search engines' }]} /></Section></>}</SettingsShell>;
}
