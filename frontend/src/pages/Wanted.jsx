import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Megaphone, Users, Plus, Bell, Wrench, Package } from 'lucide-react';
import { api } from '../lib/api';
import { formatRM, timeAgo } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import WTBForm from '../components/wtb/WTBForm';
import { EmptyState, RowSkeleton, PageHeader } from '../components/ui/Dashboard';

/** Public, anonymous demand board built from active Want-to-Buy alerts. Sellers can list a requested item in one click. */
export default function Wanted() {
  const { user, role, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState(null);
  const [type, setType] = useState('');
  const [showWTB, setShowWTB] = useState(false);
  const isSeller = role === 'seller' && !isAdmin;

  useEffect(() => { api.get('/api/stats/wanted').then(r => setRows(r.data || [])).catch(() => setRows([])); }, []);

  const shown = (rows || []).filter(r => !type || r.listingType === type);

  function sellLink(r) {
    const q = new URLSearchParams({ type: r.listingType });
    if (r.brand) q.set('brand', r.brand);
    if (r.parentToy) q.set('parent_toy', r.parentToy);
    if (r.partName) q.set('part_name', r.partName);
    return `/sell?${q}`;
  }

  return (
    <div className="container-page py-8 md:py-10">
      <PageHeader eyebrow="Wanted board" title="What collectors are looking for"
        subtitle="Live demand from buyers' Want-to-Buy alerts. Names are never shown."
        action={!isAdmin && (
          <div className="flex flex-wrap gap-2">
            {isSeller && <Link to="/sell" className="btn-primary no-underline"><Plus size={16} /> New listing</Link>}
            {/* sellers can also post their own requests (any account can buy) */}
            <button onClick={() => (user ? setShowWTB(true) : navigate('/login', { state: { from: '/wanted' } }))}
              className={isSeller ? 'btn-pill-light' : 'btn-primary'}><Bell size={16} /> Add my request</button>
          </div>
        )} />

      <div className="segmented mb-6" role="group" aria-label="Filter by type">
        {[['', 'All'], ['spare_part', 'Spare parts'], ['whole_toy', 'Whole toys']].map(([v, l]) => (
          <button key={v || 'all'} aria-pressed={type === v} onClick={() => setType(v)}>{l}</button>
        ))}
      </div>

      {rows === null ? <RowSkeleton rows={4} /> : shown.length === 0 ? (
        <EmptyState icon={Megaphone} title="No requests yet" text="When buyers create Want-to-Buy alerts, the items they want appear here for sellers." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {shown.map((r, i) => {
            const Icon = r.listingType === 'spare_part' ? Wrench : Package;
            const title = [r.partName, r.parentToy && (r.partName ? `for ${r.parentToy}` : r.parentToy)].filter(Boolean).join(' ') || r.description || `Any ${r.brand || ''} ${r.listingType === 'spare_part' ? 'spare part' : 'toy'}`;
            return (
              <div key={i} className="card p-4 flex items-center gap-4">
                <span className="cat-icon"><Icon size={18} /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold m-0 truncate">{title.charAt(0).toUpperCase() + title.slice(1)}</p>
                  <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--brown-mid)' }}>
                    {[r.listingType === 'spare_part' ? 'Spare part' : 'Whole toy', r.brand, r.maxBudget && `budget up to ${formatRM(r.maxBudget)}`, r.latestAt && timeAgo(r.latestAt)].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <span className="badge-warning flex-shrink-0" title="Buyers waiting"><Users size={12} /> {r.buyerCount}</span>
                {isSeller && <Link to={sellLink(r)} className="btn-outline btn-sm no-underline flex-shrink-0">List it</Link>}
              </div>
            );
          })}
        </div>
      )}

      {showWTB && <WTBForm onClose={() => setShowWTB(false)} onCreated={() => api.get('/api/stats/wanted').then(r => setRows(r.data || []))} />}
    </div>
  );
}
