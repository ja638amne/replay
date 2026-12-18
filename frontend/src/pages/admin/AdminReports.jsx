import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, X, ExternalLink } from 'lucide-react';
import { api } from '../../lib/api';
import { PageHeader, RowSkeleton } from '../../components/ui/Dashboard';
import { Table, Tr, Td, formatDate } from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import Alert from '../../components/ui/Alert';

const STATUS = { open: 'badge-warning', actioned: 'badge-danger', dismissed: 'badge-neutral' };
const LABEL  = { open: 'Open', actioned: 'Listing removed', dismissed: 'Dismissed' };
const FILTERS = [{ val: 'open', label: 'Open' }, { val: 'actioned', label: 'Removed' }, { val: 'dismissed', label: 'Dismissed' }, { val: '', label: 'All' }];

export default function AdminReports() {
  const [reports, setReports] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);
  const [filter, setFilter] = useState('open');
  const [deciding, setDeciding] = useState(null); // { report, action }

  useEffect(() => { api.get('/api/admin/reports').then(r => setReports(r.data || [])).catch(err => setError(err.message)); }, []);

  async function resolve(report, action, note) {
    setBusy(report.id);
    try {
      const r = await api.patch(`/api/admin/reports/${report.id}`, { action, ...(note && { note }) });
      setReports(list => list.map(x => x.id === report.id ? { ...x, status: r.data.status, resolutionNote: note || null } : x));
      window.showToast?.(action === 'remove_listing' ? 'Listing removed and seller notified.' : 'Report dismissed.');
      setDeciding(null);
    } catch (err) { window.showToast?.(err.message); } finally { setBusy(null); }
  }

  const count = (s) => (reports || []).filter(r => !s || r.status === s).length;
  const shown = (reports || []).filter(r => !filter || r.status === filter);

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Listing reports" subtitle={reports ? `${count('open')} open report${count('open') !== 1 ? 's' : ''}` : undefined} art={false} />
      {error && <Alert type="error" className="mb-4">{error}</Alert>}
      <div className="segmented mb-4" role="group" aria-label="Filter reports">
        {FILTERS.map(f => <button key={f.val || 'all'} aria-pressed={filter === f.val} onClick={() => setFilter(f.val)}>{f.label} <span className="opacity-70">{count(f.val)}</span></button>)}
      </div>
      {!reports ? <RowSkeleton rows={4} /> : (
        <Table head={['Listing', 'Reason', 'Details', 'Reported', 'Status', '']} empty={shown.length === 0 && (filter === 'open' ? 'No open reports. All caught up.' : 'No reports here.')}>
          {shown.map(r => (
            <Tr key={r.id}>
              <Td className="max-w-[220px]"><Link to={`/listings/${r.listingId}`} className="font-medium hover:underline inline-flex items-center gap-1 truncate">{r.listingTitle} <ExternalLink size={12} /></Link></Td>
              <Td>{r.reason}</Td>
              <Td muted className="max-w-[260px]">
                <span className="line-clamp-2">{r.details || '—'}</span>
                {r.resolutionNote && <span className="block text-xs mt-1" style={{ color: 'var(--cobalt)' }}>Admin note: {r.resolutionNote}</span>}
              </Td>
              <Td muted>{formatDate(r.createdAt)}</Td>
              <Td><span className={STATUS[r.status] || 'badge-neutral'}>{LABEL[r.status] || r.status}</span></Td>
              <Td>
                {r.status === 'open' && (
                  <div className="flex gap-2 justify-end">
                    <button disabled={busy === r.id} onClick={() => setDeciding({ report: r, action: 'dismiss' })} className="btn-outline btn-sm"><X size={14} /> Dismiss</button>
                    <button disabled={busy === r.id} onClick={() => setDeciding({ report: r, action: 'remove_listing' })} className="btn-danger btn-sm"><Trash2 size={14} /> Remove listing</button>
                  </div>
                )}
              </Td>
            </Tr>
          ))}
        </Table>
      )}
      {deciding && <DecideModal {...deciding} busy={busy === deciding.report.id} onClose={() => setDeciding(null)} onConfirm={(note) => resolve(deciding.report, deciding.action, note)} />}
    </div>
  );
}

/** Confirms the decision; the note is stored with the report (and sent to the seller when the listing is removed). */
function DecideModal({ report, action, busy, onClose, onConfirm }) {
  const removing = action === 'remove_listing';
  const [note, setNote] = useState(removing ? `Reported: ${report.reason}` : '');
  return (
    <Modal title={removing ? 'Remove the reported listing?' : 'Dismiss this report?'} size="sm" onClose={onClose}
      description={removing ? `“${report.listingTitle}” will be hidden and the seller told why.` : 'The listing stays online. Use this when the report is not a rule break.'}
      footer={<>
        <button onClick={onClose} className="btn-outline">Cancel</button>
        <button disabled={busy || (removing && note.trim().length < 3)} onClick={() => onConfirm(note.trim())} className={removing ? 'btn-danger' : 'btn-primary'}>
          {removing ? <><Trash2 size={15} /> Remove listing</> : <><X size={15} /> Dismiss report</>}
        </button>
      </>}>
      <label className="label" htmlFor="report-note">{removing ? 'Reason sent to the seller (required)' : 'Note (optional)'}</label>
      <textarea id="report-note" className="input" rows={3} maxLength={300} value={note} onChange={e => setNote(e.target.value)} />
    </Modal>
  );
}
