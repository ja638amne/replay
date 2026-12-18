import { useEffect, useState } from 'react';
import { Download, Ban, RotateCcw, BadgeCheck, Trash2, Flag, TicketPercent, UserCog, History } from 'lucide-react';
import { api } from '../../lib/api';
import { downloadCsv, stamp } from '../../lib/csv';
import { PageHeader, RowSkeleton } from '../../components/ui/Dashboard';
import { Table, Tr, Td, SearchInput, formatDate } from '../../components/ui/DataTable';
import Alert from '../../components/ui/Alert';

const AREAS = [{ val: '', label: 'All' }, { val: 'user', label: 'Users' }, { val: 'listing', label: 'Listings' }, { val: 'report', label: 'Reports' }, { val: 'voucher', label: 'Vouchers' }];
const ICONS = {
  'user.ban': Ban, 'user.unban': RotateCcw, 'user.verify': BadgeCheck, 'user.unverify': BadgeCheck, 'user.role': UserCog,
  'listing.remove': Trash2, 'listing.restore': RotateCcw, 'report.action': Flag, 'report.dismiss': Flag,
  'voucher.create': TicketPercent, 'voucher.enable': TicketPercent, 'voucher.disable': TicketPercent, 'voucher.delete': TicketPercent,
};
const DANGER = new Set(['user.ban', 'listing.remove', 'report.action', 'voucher.delete']);

/** Accountability: every admin action, who did it, when and why. */
export default function AdminActivity() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [area, setArea] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => { api.get('/api/admin/audit?limit=300').then(r => setRows(r.data || [])).catch(e => setError(e.message || 'The activity log could not be loaded.')); }, []);

  const q = search.trim().toLowerCase();
  const shown = (rows || []).filter(r => (!area || r.targetType === area) && (!q || [r.summary, r.reason, r.adminEmail].some(v => v?.toLowerCase().includes(q))));

  function exportCsv() {
    downloadCsv(`replay-admin-activity-${stamp()}.csv`, [
      { label: 'When', value: r => formatDate(r.createdAt) }, { label: 'Admin', value: r => r.adminEmail || r.adminUid },
      { label: 'Action', value: r => r.action }, { label: 'Summary', value: r => r.summary }, { label: 'Reason', value: r => r.reason || '' },
      { label: 'Record type', value: r => r.targetType }, { label: 'Record ID', value: r => r.targetId },
    ], shown);
  }

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Activity log" subtitle="Every moderation and settings change, with who made it and why." art={false}
        action={<button onClick={exportCsv} disabled={!shown.length} className="btn-outline"><Download size={16} /> Export CSV</button>} />
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="segmented" role="group" aria-label="Filter by area">
          {AREAS.map(a => <button key={a.val || 'all'} aria-pressed={area === a.val} onClick={() => setArea(a.val)}>{a.label}</button>)}
        </div>
        <div className="ml-auto"><SearchInput value={search} onChange={setSearch} placeholder="Search action, reason or admin" width="w-72" /></div>
      </div>
      {error && <Alert type="error" className="mb-4">{error}</Alert>}
      {!rows ? <RowSkeleton rows={5} /> : (
        <Table head={['When', 'Action', 'Reason', 'Admin']} empty={shown.length === 0 && 'No admin actions recorded yet. Actions taken from now on appear here.'}>
          {shown.map(r => {
            const Icon = ICONS[r.action] || History;
            return (
              <Tr key={r.id}>
                <Td muted className="whitespace-nowrap">{formatDate(r.createdAt)}</Td>
                <Td>
                  <span className="inline-flex items-center gap-2">
                    <span className="cat-icon w-8 h-8" style={DANGER.has(r.action) ? { background: '#FEE4E2', color: 'var(--danger)' } : undefined}><Icon size={15} /></span>
                    <span className="font-medium">{r.summary}</span>
                  </span>
                </Td>
                <Td muted className="max-w-[280px]"><span className="line-clamp-2">{r.reason || '—'}</span></Td>
                <Td muted>{r.adminEmail || r.adminUid}</Td>
              </Tr>
            );
          })}
        </Table>
      )}
    </div>
  );
}
