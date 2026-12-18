import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, ExternalLink, RotateCcw, Download } from 'lucide-react';
import { api } from '../../lib/api';
import { formatRM } from '../../lib/constants';
import { downloadCsv, stamp } from '../../lib/csv';
import { PageHeader, RowSkeleton, StatusBadge } from '../../components/ui/Dashboard';
import { Table, Tr, Td, SearchInput, formatDate } from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import Alert from '../../components/ui/Alert';

const STATUS_OPTS = [
  { val: '', label: 'All' }, { val: 'active', label: 'Active' }, { val: 'sold', label: 'Sold' }, { val: 'removed', label: 'Removed' },
];
const TYPE_OPTS = [{ val: '', label: 'All types' }, { val: 'spare_part', label: 'Spare parts' }, { val: 'whole_toy', label: 'Whole toys' }];
const REMOVE_REASONS = ['Counterfeit or replica item', 'Prohibited item', 'Misleading description or photos', 'Duplicate listing', 'Price manipulation', 'Offensive content'];

export default function AdminListings() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [filter, setFilter]     = useState('');
  const [type, setType]         = useState('');
  const [search, setSearch]     = useState('');
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy]         = useState(null);

  function load(status) {
    setLoading(true); setFilter(status); setError('');
    api.get(`/api/admin/listings${status ? `?status=${status}` : ''}`)
      .then(r => setListings(r.data || []))
      .catch(err => setError(err.message || 'Listings could not be loaded.'))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(''); }, []);

  async function removeListing(l, reason) {
    setBusy(l.id);
    try {
      await api.patch(`/api/admin/listings/${l.id}/remove`, { reason });
      setListings(list => list.map(x => x.id === l.id ? { ...x, status: 'removed', removedByAdmin: true, removalReason: reason } : x));
      window.showToast?.('Listing removed. The seller was told why.');
      setRemoving(null);
    } catch (err) { window.showToast?.(err.message || 'Could not remove the listing.'); } finally { setBusy(null); }
  }

  async function restoreListing(l) {
    setBusy(l.id);
    try {
      await api.patch(`/api/admin/listings/${l.id}/restore`, {});
      setListings(list => list.map(x => x.id === l.id ? { ...x, status: 'active', removedByAdmin: false, removalReason: null } : x));
      window.showToast?.('Listing restored and the seller notified.');
    } catch (err) { window.showToast?.(err.message || 'Could not restore the listing.'); } finally { setBusy(null); }
  }

  const q = search.trim().toLowerCase();
  const filtered = listings.filter(l => (!type || l.listingType === type) && (!q || [l.title, l.brand, l.sellerName].some(v => v?.toLowerCase().includes(q))));

  function exportCsv() {
    downloadCsv(`replay-listings-${stamp()}.csv`, [
      { label: 'Title', value: l => l.title }, { label: 'Type', value: l => (l.listingType === 'spare_part' ? 'Spare part' : 'Whole toy') },
      { label: 'Brand', value: l => l.brand }, { label: 'Price (RM)', value: l => Number(l.price).toFixed(2) }, { label: 'Seller', value: l => l.sellerName },
      { label: 'Status', value: l => l.status }, { label: 'Removal reason', value: l => l.removalReason || '' },
      { label: 'Views', value: l => l.views || 0 }, { label: 'Listed', value: l => formatDate(l.createdAt) },
    ], filtered);
  }

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Listing moderation" subtitle={`${listings.length} listing${listings.length !== 1 ? 's' : ''}`} art={false}
        action={<button onClick={exportCsv} disabled={!filtered.length} className="btn-outline"><Download size={16} /> Export CSV</button>} />

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="segmented" role="group" aria-label="Filter by status">
          {STATUS_OPTS.map(s => <button key={s.val || 'all'} aria-pressed={filter === s.val} onClick={() => load(s.val)}>{s.label}</button>)}
        </div>
        <select value={type} onChange={e => setType(e.target.value)} className="input pill-select w-auto" aria-label="Filter by type">
          {TYPE_OPTS.map(t => <option key={t.val} value={t.val}>{t.label}</option>)}
        </select>
        <div className="ml-auto"><SearchInput value={search} onChange={setSearch} placeholder="Search title, brand or seller" /></div>
      </div>
      {error && <Alert type="error" className="mb-4">{error}</Alert>}

      {loading ? <RowSkeleton rows={5} /> : (
        <Table head={['Listing', 'Brand', 'Price', 'Seller', 'Status', 'Views', '']} empty={filtered.length === 0 && 'No listings found.'}>
          {filtered.map(l => (
            <Tr key={l.id}>
              <Td className="max-w-xs">
                <p className="font-medium truncate m-0">{l.title}</p>
                <p className="text-xs m-0" style={{ color: 'var(--brown-mid)' }}>{l.listingType === 'spare_part' ? 'Spare part' : 'Whole toy'} · {formatDate(l.createdAt)}</p>
                {l.status === 'removed' && l.removalReason && <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--danger)' }}>Removed: {l.removalReason}</p>}
              </Td>
              <Td muted>{l.brand}</Td>
              <Td className="font-semibold whitespace-nowrap">{formatRM(l.price)}</Td>
              <Td muted>{l.sellerName}</Td>
              <Td><StatusBadge status={l.status} /></Td>
              <Td muted>{l.views || 0}</Td>
              <Td>
                <div className="flex gap-1 justify-end">
                  {l.status !== 'removed' && (
                    <Link to={`/listings/${l.id}`} className="btn-ghost btn-sm no-underline" aria-label={`Open ${l.title}`} title="Open"><ExternalLink size={14} /></Link>
                  )}
                  {l.status === 'active' && (
                    <button onClick={() => setRemoving(l)} className="btn-danger btn-sm"><Trash2 size={14} /> Remove</button>
                  )}
                  {l.status === 'removed' && l.removedByAdmin && (
                    <button onClick={() => restoreListing(l)} disabled={busy === l.id} className="btn-outline btn-sm"><RotateCcw size={14} /> Restore</button>
                  )}
                </div>
              </Td>
            </Tr>
          ))}
        </Table>
      )}

      {removing && <RemoveModal listing={removing} busy={busy === removing.id} onClose={() => setRemoving(null)} onConfirm={(reason) => removeListing(removing, reason)} />}
    </div>
  );
}

function RemoveModal({ listing, busy, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  const ok = reason.trim().length >= 3;
  return (
    <Modal title="Remove listing?" description={`“${listing.title}” by ${listing.sellerName} will be hidden from the marketplace. The seller sees the reason you give.`}
      size="sm" onClose={onClose}
      footer={<>
        <button onClick={onClose} className="btn-outline">Cancel</button>
        <button disabled={!ok || busy} onClick={() => onConfirm(reason.trim())} className="btn-danger"><Trash2 size={15} /> Remove listing</button>
      </>}>
      <label className="label" htmlFor="remove-reason">Reason (required)</label>
      <div className="flex flex-wrap gap-1.5 mb-2">{REMOVE_REASONS.map(r => <button key={r} type="button" onClick={() => setReason(r)} className={`price-chip ${reason === r ? 'is-on' : ''}`}>{r}</button>)}</div>
      <textarea id="remove-reason" className="input" rows={3} maxLength={300} value={reason} onChange={e => setReason(e.target.value)} placeholder="Explain what breaks the marketplace rules" />
    </Modal>
  );
}
