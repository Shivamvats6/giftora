import { DataTable, EmptyState, SearchInput } from '../../components/ui';
import { PageHeader, useList } from '../../components/admin/kit';
import { dateFmt } from '../../lib/format';
export default function Logs() {
  const list = useList('/admin/logs', { limit: 25 });
  return <><PageHeader title="Activity logs" sub="A record of sensitive actions taken in the dashboard. Secret values are never logged." />
    <div className="ad-toolbar"><SearchInput className="ad-search" value={list.params.search || ''} onChange={v => list.set({ search: v })} placeholder="Search action, person or details" /></div>
    <div className="card"><DataTable columns={[{ key: 'createdAt', label: 'When', primary: true, render: l => dateFmt(l.createdAt, true) }, { key: 'actorName', label: 'Who', render: l => l.actorName || 'System' }, { key: 'action', label: 'Action', render: l => <code>{l.action}</code> }, { key: 'summary', label: 'Details', full: true }, { key: 'ip', label: 'IP', render: l => l.ip || '—' }]}
      rows={list.items} loading={list.loading} error={list.error} onRetry={list.reload} pagination={list.pagination} empty={<EmptyState title="No activity yet" />} /></div></>;
}
