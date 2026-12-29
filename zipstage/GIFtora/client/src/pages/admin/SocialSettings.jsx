import { Input } from '../../components/ui';
import { Section, SettingsShell, useSettings } from '../../components/admin/kit';
const NETS = [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['twitter', 'X (Twitter)'], ['linkedin', 'LinkedIn'], ['youtube', 'YouTube']];
export default function SocialSettings() {
  const s = useSettings('social');
  return <SettingsShell s={s} title="Social media" sub="Links appear in the store footer. Empty ones are hidden.">{s.v && <Section title="Profiles"><div className="form-grid cols-2">{NETS.map(([k, l]) => <Input key={k} label={l} type="url" placeholder="https://" value={s.v[k]} onChange={e => s.set(k, e.target.value)} />)}</div></Section>}</SettingsShell>;
}
