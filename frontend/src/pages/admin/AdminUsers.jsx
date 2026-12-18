import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BadgeCheck, Ban, RotateCcw, Eye, Download, Store, ShoppingBag } from 'lucide-react';
import { api } from '../../lib/api';
import { formatRM } from '../../lib/constants';
import { downloadCsv, stamp } from '../../lib/csv';
import { PageHeader, RowSkeleton, StatusBadge } from '../../components/ui/Dashboard';
import { Table, Tr, Td, SearchInput, formatDate } from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import Alert from '../../components/ui/Alert';

const FILTERS = [
  { val: '', label: 'All' }, { val: 'buyer', label: 'Buyers' }, { val: 'seller', label: 'Sellers' },
  { val: 'admin', label: 'Admins' }, { val: 'banned', label: 'Banned' },
];
const BAN_REASONS = ['Fraud or scam attempt', 'Selling counterfeit items', 'Abusive behaviour', 'Repeated policy violations', 'Spam'];

export default function AdminUsers() {
  const [params, setParams]   = useSearchParams();
  const [users, setUsers]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [search, setSearch]   = useState('');
  const [busy, setBusy]       = useState(null);
  const [viewing, setViewing] = useState(null);   // uid shown in the detail modal
  const [banning, setBanning] = useState(null);   // user being banned (reason modal)
  const filter = params.get('filter') || '';

  useEffect(() => {
    api.get('/api/admin/users').then(r => setUsers(r.data || []))
      .catch(err => setError(err.message || 'Users could not be loaded.'))
      .finally(() => setLoading(false));
  }, []);

  const patchUser = (uid, changes) => setUsers(u => u.map(x => x.uid === uid ? { ...x, ...changes } : x));

  async function toggleVerify(u) {
    setBusy(u.uid + 'verify');
    try {
      const res = await api.patch(`/api/admin/users/${u.uid}/verify`, {});
      patchUser(u.uid, { verified: res.verified });
      window.showToast?.(res.verified ? 'User verified.' : 'Verification removed.');
    } catch (err) { window.showToast?.(err.message || 'Action failed.'); } finally { setBusy(null); }
  }

  async function setBan(u, reason) {
    setBusy(u.uid + 'ban');
    try {
      const res = await api.patch(`/api/admin/users/${u.uid}/ban`, reason ? { reason } : {});
      patchUser(u.uid, { disabled: res.disabled, banReason: res.disabled ? reason : null });
      window.showToast?.(res.disabled ? 'User banned and signed out.' : 'Ban lifted.');
      setBanning(null);
    } catch (err) { window.showToast?.(err.message || 'Action failed.'); } finally { setBusy(null); }
  }

  async function setRole(u, role) {
    setBusy(u.uid + 'role');
    try {
      await api.patch(`/api/admin/users/${u.uid}/role`, { role });
      patchUser(u.uid, { role });
      window.showToast?.(`Changed to a ${role} account. The user has been notified.`);
    } catch (err) { window.showToast?.(err.message || 'Could not change the role.'); } finally { setBusy(null); }
  }

  const q = search.trim().toLowerCase();
  const filtered = users.filter(u =>
    (!filter || (filter === 'banned' ? u.disabled : filter === 'admin' ? u.isAdmin : !u.isAdmin && u.role === filter)) &&
    (!q || [u.email, u.username, u.displayName].some(v => v?.toLowerCase().includes(q))));
  const countOf = (f) => users.filter(u => !f || (f === 'banned' ? u.disabled : f === 'admin' ? u.isAdmin : !u.isAdmin && u.role === f)).length;

  function exportCsv() {
    downloadCsv(`replay-users-${stamp()}.csv`, [
      { label: 'Name', value: u => u.displayName }, { label: 'Username', value: u => u.username }, { label: 'Email', value: u => u.email },
      { label: 'Role', value: u => (u.isAdmin ? 'admin' : u.role) }, { label: 'Verified', value: u => (u.verified ? 'yes' : 'no') },
      { label: 'Banned', value: u => (u.disabled ? 'yes' : 'no') }, { label: 'Ban reason', value: u => u.banReason || '' },
      { label: 'Joined', value: u => formatDate(u.createdAt) }, { label: 'Last sign-in', value: u => (u.lastSignIn ? formatDate(u.lastSignIn) : '') },
    ], filtered);
  }

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Users" subtitle={`${users.length} registered account${users.length !== 1 ? 's' : ''}`} art={false}
        action={<button onClick={exportCsv} disabled={!filtered.length} className="btn-outline"><Download size={16} /> Export CSV</button>} />

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="segmented" role="group" aria-label="Filter users">
          {FILTERS.map(f => (
            <button key={f.val || 'all'} aria-pressed={filter === f.val} onClick={() => setParams(f.val ? { filter: f.val } : {}, { replace: true })}>
              {f.label} <span className="opacity-70">{countOf(f.val)}</span>
            </button>
          ))}
        </div>
        <div className="ml-auto"><SearchInput value={search} onChange={setSearch} placeholder="Search name, username or email" width="w-72" /></div>
      </div>
      {error && <Alert type="error" className="mb-6">{error}</Alert>}

      {loading ? <RowSkeleton rows={5} /> : (
        <Table head={['User', 'Email', 'Joined', 'Role', 'Status', '']} empty={filtered.length === 0 && 'No users match.'}>
          {filtered.map(u => (
            <Tr key={u.uid}>
              <Td>
                <button onClick={() => setViewing(u.uid)} className="text-left hover:underline">
                  <span className="block font-medium">{u.displayName || '—'}</span>
                  {u.username && <span className="block text-xs" style={{ color: 'var(--brown-mid)' }}>@{u.username}</span>}
                </button>
              </Td>
              <Td muted>{u.email}</Td>
              <Td muted>{formatDate(u.createdAt)}</Td>
              <Td>{u.isAdmin ? <span className="badge-warning">Admin</span> : <span className={u.role === 'seller' ? 'badge-spare' : 'badge-neutral'}>{u.role === 'seller' ? 'Seller' : 'Buyer'}</span>}</Td>
              <Td>
                <div className="flex gap-1 flex-wrap">
                  {u.verified && <span className="badge-success">Verified</span>}
                  {u.disabled && <span className="badge-danger" title={u.banReason || ''}>Banned</span>}
                  {!u.verified && !u.disabled && <span style={{ color: 'var(--brown-lt)' }}>—</span>}
                </div>
              </Td>
              <Td>
                <div className="flex gap-2 justify-end">
                  <button onClick={() => setViewing(u.uid)} className="btn-ghost btn-sm" title="View details"><Eye size={14} /> View</button>
                  <button onClick={() => toggleVerify(u)} disabled={busy === u.uid + 'verify'} className="btn-outline btn-sm">
                    <BadgeCheck size={14} /> {u.verified ? 'Unverify' : 'Verify'}
                  </button>
                  {!u.isAdmin && (u.disabled
                    ? <button onClick={() => setBan(u, null)} disabled={busy === u.uid + 'ban'} className="btn-outline btn-sm"><RotateCcw size={14} /> Unban</button>
                    : <button onClick={() => setBanning(u)} className="btn-danger btn-sm"><Ban size={14} /> Ban</button>)}
                </div>
              </Td>
            </Tr>
          ))}
        </Table>
      )}

      {viewing && <UserDetail uid={viewing} busy={busy} onClose={() => setViewing(null)}
        onRole={(u, r) => setRole(u, r)} onVerify={toggleVerify} onBan={(u) => { setViewing(null); setBanning(u); }} onUnban={(u) => setBan(u, null)} />}
      {banning && <BanModal user={banning} busy={busy === banning.uid + 'ban'} onClose={() => setBanning(null)} onConfirm={(reason) => setBan(banning, reason)} />}
    </div>
  );
}

/** Ban needs a reason: it is stored on the account and in the activity log. */
function BanModal({ user, busy, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  const ok = reason.trim().length >= 3;
  return (
    <Modal title={`Ban ${user.displayName || user.email}?`} description="They will be signed out everywhere and cannot log in until the ban is lifted." size="sm" onClose={onClose}
      footer={<><button onClick={onClose} className="btn-outline">Cancel</button>
        <button disabled={!ok || busy} onClick={() => onConfirm(reason.trim())} className="btn-danger"><Ban size={15} /> Ban account</button></>}>
      <label className="label" htmlFor="ban-reason">Reason (required)</label>
      <div className="flex flex-wrap gap-1.5 mb-2">{BAN_REASONS.map(r => <button key={r} type="button" onClick={() => setReason(r)} className={`price-chip ${reason === r ? 'is-on' : ''}`}>{r}</button>)}</div>
      <textarea id="ban-reason" className="input" rows={3} maxLength={300} value={reason} onChange={e => setReason(e.target.value)} placeholder="Explain why this account is being banned" />
    </Modal>
  );
}

/** Full picture of one account before taking action. */
function UserDetail({ uid, busy, onClose, onRole, onVerify, onBan, onUnban }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get(`/api/admin/users/${uid}`).then(r => setD(r.data)).catch(e => setError(e.message || 'Could not load this user.')); }, [uid]);

  const changeRole = async (role) => { await onRole(d, role); setD(x => ({ ...x, role })); };

  return (
    <Modal title={d ? (d.displayName || d.email) : 'User'} description={d?.email} size="lg" onClose={onClose}
      footer={d && !d.isAdmin && <>
        <button onClick={() => { onVerify(d); setD(x => ({ ...x, verified: !x.verified })); }} className="btn-outline"><BadgeCheck size={15} /> {d.verified ? 'Unverify' : 'Verify'}</button>
        {d.role === 'seller'
          ? <button disabled={busy === uid + 'role'} onClick={() => changeRole('buyer')} className="btn-outline"><ShoppingBag size={15} /> Make buyer</button>
          : <button disabled={busy === uid + 'role'} onClick={() => changeRole('seller')} className="btn-outline"><Store size={15} /> Make seller</button>}
        {d.disabled
          ? <button onClick={() => { onUnban(d); setD(x => ({ ...x, disabled: false, banReason: null })); }} className="btn-outline"><RotateCcw size={15} /> Unban</button>
          : <button onClick={() => onBan(d)} className="btn-danger"><Ban size={15} /> Ban</button>}
      </>}>
      {error && <Alert type="error">{error}</Alert>}
      {!d && !error && <RowSkeleton rows={3} />}
      {d && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5">
            {d.isAdmin ? <span className="badge-warning">Admin</span> : <span className={d.role === 'seller' ? 'badge-spare' : 'badge-neutral'}>{d.role === 'seller' ? 'Seller' : 'Buyer'}</span>}
            {d.verified && <span className="badge-success">Verified</span>}
            {d.disabled && <span className="badge-danger">Banned</span>}
            {d.reports.open > 0 && <span className="badge-danger">{d.reports.open} open report{d.reports.open > 1 ? 's' : ''}</span>}
          </div>
          {d.disabled && d.banReason && <Alert type="error">Ban reason: {d.banReason}</Alert>}

          <dl className="kv">
            <dt>Username</dt><dd>{d.username ? <Link to={`/sellers/${d.username}`} target="_blank">@{d.username}</Link> : '—'}</dd>
            <dt>Joined</dt><dd>{formatDate(d.createdAt)}</dd>
            <dt>Last sign-in</dt><dd>{d.lastSignIn ? formatDate(d.lastSignIn) : 'Never'}</dd>
            <dt>Location</dt><dd>{d.location || '—'}</dd>
            <dt>Rating</dt><dd>{d.rating ? `${d.rating.avg} / 5 (${d.rating.count})` : 'No reviews'}</dd>
          </dl>

          <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
            <MiniStat label="Listings" value={d.listings.total} hint={`${d.listings.active} active · ${d.listings.removed} removed`} />
            <MiniStat label="Sales" value={d.sales.count} hint={formatRM(d.sales.revenue)} />
            <MiniStat label="Purchases" value={d.purchases.count} hint={formatRM(d.purchases.spent)} />
            <MiniStat label="Reports" value={d.reports.total} hint={`${d.reports.open} open`} />
          </div>

          {d.recentListings.length > 0 && (
            <div>
              <p className="section-title mb-2" style={{ fontSize: 14 }}>Recent listings</p>
              <ul className="list-none p-0 m-0 space-y-1.5">
                {d.recentListings.map(l => (
                  <li key={l.id} className="flex items-center justify-between gap-3 text-sm">
                    <Link to={`/listings/${l.id}`} target="_blank" className="truncate">{l.title}</Link>
                    <span className="flex items-center gap-2 flex-shrink-0"><span className="font-semibold">{formatRM(l.price)}</span><StatusBadge status={l.status} /></span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <p className="section-title mb-2" style={{ fontSize: 14 }}>Admin history</p>
            {d.history.length === 0 ? <p className="text-sm m-0" style={{ color: 'var(--brown-mid)' }}>No admin actions on this account yet.</p> : (
              <ul className="list-none p-0 m-0 space-y-1.5 text-sm">
                {d.history.map((h, i) => (
                  <li key={i}><b>{h.summary}</b>{h.reason && <> — {h.reason}</>} <span style={{ color: 'var(--brown-mid)' }}>· {formatDate(h.createdAt)}{h.adminEmail ? ` · ${h.adminEmail}` : ''}</span></li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

function MiniStat({ label, value, hint }) {
  return (
    <div className="p-3" style={{ background: '#F7F9FF', borderRadius: 16, boxShadow: 'inset 0 0 0 1px #E4EBFB' }}>
      <p className="text-xs font-semibold m-0" style={{ color: 'var(--brown-mid)' }}>{label}</p>
      <p className="stat-value m-0" style={{ fontSize: 24 }}>{value}</p>
      <p className="text-xs m-0" style={{ color: 'var(--brown-mid)' }}>{hint}</p>
    </div>
  );
}
