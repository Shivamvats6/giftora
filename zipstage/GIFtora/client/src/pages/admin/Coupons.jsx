import ResourcePage from '../../components/admin/ResourcePage';
import { Badge, Switch } from '../../components/ui';
import { dateFmt, money } from '../../lib/format';
export default function Coupons() {
  return <ResourcePage cfg={{ title: 'Coupons & discounts', sub: 'Codes customers can apply at checkout. Usage is counted after payment succeeds.', path: 'coupons', noun: 'Coupon', searchPlaceholder: 'Search by code', filters: [{ key: 'type', label: 'All types', options: [{ value: 'percentage', label: 'Percentage' }, { value: 'flat', label: 'Flat amount' }] }],
    defaults: { code: '', description: '', type: 'percentage', value: 10, minOrder: 0, maxDiscount: '', usageLimit: '', startsAt: '', expiresAt: '', active: true },
    columns: ({ toggle }) => [
      { key: 'code', label: 'Code', primary: true, render: r => <div><b className="num" style={{ letterSpacing: '.04em' }}>{r.code}</b><div className="muted" style={{ fontSize: 12.5 }}>{r.description}</div></div> },
      { key: 'value', label: 'Discount', render: r => <span className="num">{r.type === 'percentage' ? `${r.value}%` : money(r.value)}{r.maxDiscount ? <span className="muted"> up to {money(r.maxDiscount)}</span> : ''}</span> },
      { key: 'minOrder', label: 'Min order', render: r => <span className="num">{money(r.minOrder)}</span> },
      { key: 'usedCount', label: 'Used', render: r => <span className="num">{r.usedCount}{r.usageLimit ? ` / ${r.usageLimit}` : ''}</span> },
      { key: 'expiresAt', label: 'Expires', render: r => r.expiresAt ? <Badge tone={new Date(r.expiresAt) < new Date() ? 'danger' : 'neutral'} plain>{dateFmt(r.expiresAt)}</Badge> : <span className="muted">Never</span> },
      { key: 'active', label: 'Active', stop: true, render: r => <Switch checked={r.active} onChange={() => toggle(r, 'active')} /> }],
    fields: [{ key: 'code', label: 'Code', required: true, hint: 'Letters and numbers, no spaces.' }, { key: 'type', label: 'Type', type: 'select', options: [{ value: 'percentage', label: 'Percentage off' }, { value: 'flat', label: 'Flat amount off' }] },
      { key: 'value', label: 'Value', type: 'number', required: true, hint: 'Percent or rupees, depending on the type.' }, { key: 'maxDiscount', label: 'Maximum discount (₹)', type: 'number', hint: 'Caps percentage discounts.' },
      { key: 'minOrder', label: 'Minimum order (₹)', type: 'number' }, { key: 'usageLimit', label: 'Total usage limit', type: 'number', hint: 'Leave empty for unlimited.' },
      { key: 'startsAt', label: 'Starts on', type: 'date' }, { key: 'expiresAt', label: 'Expires on', type: 'date' }, { key: 'description', label: 'Description', type: 'textarea' }, { key: 'active', label: 'Active', type: 'switch' }] }} />;
}
