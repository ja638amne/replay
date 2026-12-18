import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, Eye, AlertTriangle } from 'lucide-react';
import { api } from '../../lib/api';
import { formatRM } from '../../lib/constants';
import { downloadCsv, stamp } from '../../lib/csv';
import { PageHeader, RowSkeleton, StatusBadge } from '../../components/ui/Dashboard';
import { Table, Tr, Td, SearchInput, formatDate } from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import Alert from '../../components/ui/Alert';

const FILTERS = [
  { val: '', label: 'All' }, { val: 'paid', label: 'To ship' }, { val: 'stalled', label: 'Late' },
  { val: 'shipped', label: 'Shipped' }, { val: 'completed', label: 'Completed' },
];
const SOLD = ['paid', 'shipped', 'completed'];

export default function AdminOrders() {
  const [params, setParams]   = useSearchParams();
  const [orders, setOrders]   = useState([]);
  const [lateDays, setLateDays] = useState(3);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [search, setSearch]   = useState('');
  const [viewing, setViewing] = useState(null);
  const filter = params.get('filter') || '';

  useEffect(() => {
    api.get('/api/admin/orders').then(r => { setOrders(r.data || []); if (r.stalledAfterDays) setLateDays(r.stalledAfterDays); })
      .catch(err => setError(err.message || 'Orders could not be loaded.'))
      .finally(() => setLoading(false));
  }, []);

  const matches = (o, f) => !f || (f === 'stalled' ? o.stalled : o.status === f);
  const q = search.trim().toLowerCase();
  const filtered = orders.filter(o => matches(o, filter) &&
    (!q || [o.listingTitle, o.id, o.voucherCode, o.buyerEmail, o.sellerEmail, o.sellerName, o.trackingNumber].some(v => v?.toLowerCase().includes(q))));
  const totalRevenue = orders.filter(o => SOLD.includes(o.status)).reduce((s, o) => s + Number(o.amount || 0), 0);

  function exportCsv() {
    downloadCsv(`replay-orders-${stamp()}.csv`, [
      { label: 'Order ID', value: o => o.id }, { label: 'Item', value: o => o.listingTitle }, { label: 'Buyer', value: o => o.buyerEmail },
      { label: 'Seller', value: o => o.sellerEmail || o.sellerName }, { label: 'Amount (RM)', value: o => Number(o.amount || 0).toFixed(2) },
      { label: 'Discount (RM)', value: o => Number(o.discountAmount || 0).toFixed(2) }, { label: 'Voucher', value: o => o.voucherCode || '' },
      { label: 'Status', value: o => o.status }, { label: 'Courier', value: o => o.courier || '' }, { label: 'Tracking', value: o => o.trackingNumber || '' },
      { label: 'Ordered', value: o => formatDate(o.createdAt) }, { label: 'Demo payment', value: o => (o.simulated ? 'yes' : 'no') },
    ], filtered);
  }

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Orders" art={false}
        subtitle={`${orders.length} order${orders.length !== 1 ? 's' : ''} · ${formatRM(totalRevenue)} revenue`}
        action={<button onClick={exportCsv} disabled={!filtered.length} className="btn-outline"><Download size={16} /> Export CSV</button>} />

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="segmented" role="group" aria-label="Filter orders">
          {FILTERS.map(f => (
            <button key={f.val || 'all'} aria-pressed={filter === f.val} onClick={() => setParams(f.val ? { filter: f.val } : {}, { replace: true })}>
              {f.label} <span className="opacity-70">{orders.filter(o => matches(o, f.val)).length}</span>
            </button>
          ))}
        </div>
        <div className="ml-auto"><SearchInput value={search} onChange={setSearch} placeholder="Search item, email, order ID, tracking" width="w-72" /></div>
      </div>
      {filter === 'stalled' && <Alert type="info" className="mb-4">Orders paid more than {lateDays} days ago that the seller has not shipped yet. Consider contacting the seller.</Alert>}
      {error && <Alert type="error" className="mb-4">{error}</Alert>}

      {loading ? <RowSkeleton rows={5} /> : (
        <Table head={['Order', 'Item', 'Buyer → Seller', 'Amount', 'Status', 'Date', '']} empty={filtered.length === 0 && 'No orders found.'}>
          {filtered.map(o => (
            <Tr key={o.id}>
              <Td mono muted>#{o.id.slice(0, 8)}</Td>
              <Td className="max-w-[220px]"><p className="font-medium truncate m-0">{o.listingTitle || 'Unknown listing'}</p></Td>
              <Td muted className="max-w-[240px]"><span className="block truncate text-xs">{o.buyerEmail || '—'}</span><span className="block truncate text-xs">→ {o.sellerEmail || o.sellerName || '—'}</span></Td>
              <Td className="font-semibold whitespace-nowrap">{formatRM(o.amount)}{o.discountAmount > 0 && <span className="block text-xs font-normal" style={{ color: 'var(--success)' }}>− {formatRM(o.discountAmount)}</span>}</Td>
              <Td>
                <div className="flex gap-1 items-center flex-wrap">
                  <StatusBadge status={o.status} />
                  {o.stalled && <span className="badge-danger" title={`Not shipped after ${lateDays} days`}><AlertTriangle size={11} /> Late</span>}
                  {o.simulated && <span className="badge-neutral" title="Paid with a demo payment (no real money)">Demo</span>}
                </div>
              </Td>
              <Td muted>{formatDate(o.createdAt)}</Td>
              <Td><button onClick={() => setViewing(o)} className="btn-ghost btn-sm"><Eye size={14} /> View</button></Td>
            </Tr>
          ))}
        </Table>
      )}

      {viewing && <OrderDetail order={viewing} lateDays={lateDays} onClose={() => setViewing(null)} />}
    </div>
  );
}

function OrderDetail({ order: o, lateDays, onClose }) {
  const steps = [
    ['Ordered and paid', o.createdAt],
    ['Shipped', o.shippedAt],
    ['Received by buyer', o.receivedAt],
  ];
  return (
    <Modal title={`Order #${o.id.slice(0, 8)}`} description={o.listingTitle} size="lg" onClose={onClose}
      footer={<>{o.listingId && <Link to={`/listings/${o.listingId}`} target="_blank" className="btn-outline no-underline">Open listing</Link>}<button onClick={onClose} className="btn-primary">Close</button></>}>
      {o.stalled && <Alert type="error" className="mb-4">Paid more than {lateDays} days ago and not shipped yet.</Alert>}
      <dl className="kv mb-5">
        <dt>Status</dt><dd><StatusBadge status={o.status} /> {o.simulated && <span className="badge-neutral">Demo payment</span>}</dd>
        <dt>Buyer</dt><dd>{o.buyerName ? `${o.buyerName} · ` : ''}{o.buyerEmail || '—'}</dd>
        <dt>Seller</dt><dd>{o.sellerName ? `${o.sellerName} · ` : ''}{o.sellerEmail || '—'}</dd>
        <dt>List price</dt><dd>{formatRM(o.listPrice ?? o.amount)}</dd>
        <dt>Discount</dt><dd>{o.discountAmount > 0 ? `− ${formatRM(o.discountAmount)}${o.voucherCode ? ` (${o.voucherCode})` : ''}` : '—'}</dd>
        <dt>Paid</dt><dd>{formatRM(o.amount)}</dd>
        <dt>Courier</dt><dd>{o.courier || '—'}</dd>
        <dt>Tracking no.</dt><dd className="font-mono">{o.trackingNumber || '—'}</dd>
        <dt>Payment ref.</dt><dd className="font-mono text-xs">{o.checkoutId || '—'}</dd>
      </dl>
      <p className="section-title mb-2" style={{ fontSize: 14 }}>Timeline</p>
      <ol className="mock-steps">
        {steps.map(([label, at]) => (
          <li key={label} style={{ opacity: at ? 1 : 0.4 }}>
            <span className="mock-step-dot" style={{ background: at ? 'var(--cobalt)' : '#C9D6F7' }} />
            <span><span className="block text-sm font-semibold">{label}</span><span className="block text-xs" style={{ color: 'var(--brown-mid)' }}>{at ? formatDate(at) : 'Not yet'}</span></span>
          </li>
        ))}
      </ol>
    </Modal>
  );
}
