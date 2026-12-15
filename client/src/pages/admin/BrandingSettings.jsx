import { ImageUpload, Input, Select } from '../../components/ui';
import { Notice, Section, SettingsShell, useSettings } from '../../components/admin/kit';

const FONTS = ['Plus Jakarta Sans', 'Inter', 'Manrope'];
const Color = ({ label, k, s }) => <div className="field"><span className="label">{label}</span><div className="row"><input type="color" className="ad-color" aria-label={label} value={s.v[k] || '#000000'} onChange={e => s.set(k, e.target.value)} /><Input aria-label={`${label} hex`} value={s.v[k] || ''} onChange={e => s.set(k, e.target.value)} maxLength={7} /></div></div>;

export default function BrandingSettings() {
  const s = useSettings('branding');
  return <SettingsShell s={s} title="Logo, colours & fonts" sub="Your brand across the store and the dashboard.">{s.v && <>
    <Section title="Logo & favicon"><div className="form-grid cols-2"><ImageUpload label="Logo" value={s.v.logo} onChange={v => s.set('logo', v)} hint="PNG, SVG or WebP with a transparent background. Leave empty to use the GIFtora mark." /><ImageUpload label="Favicon" value={s.v.favicon} onChange={v => s.set('favicon', v)} hint="Square, at least 64×64." /></div></Section>
    <Section title="Colours" sub="Changes apply across the store after you save."><div className="form-grid cols-3"><Color label="Primary (violet)" k="primaryColor" s={s} /><Color label="Accent (orange)" k="accentColor" s={s} /><Color label="Navy" k="navyColor" s={s} /></div>
      <div className="ad-swatch" style={{ '--p': s.v.primaryColor, '--a': s.v.accentColor, '--n': s.v.navyColor }}><span /><span /><span /></div></Section>
    <Section title="Typography"><div className="form-grid cols-3"><Select label="Headings" value={s.v.headingFont} onChange={e => s.set('headingFont', e.target.value)} options={FONTS} /><Select label="Body" value={s.v.bodyFont} onChange={e => s.set('bodyFont', e.target.value)} options={FONTS} /><Select label="Interface" value={s.v.uiFont} onChange={e => s.set('uiFont', e.target.value)} options={FONTS} /></div>
      <Notice>These three fonts are bundled with the site, so pages load fast and no data is sent to Google.</Notice></Section></>}</SettingsShell>;
}
