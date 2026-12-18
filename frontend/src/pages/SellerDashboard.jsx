import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus, Package, Eye, Handshake, Wallet, Pencil, Trash2, ArrowRight, Clock, CheckCircle2, XCircle, Repeat, Receipt,
  Truck, Star, Megaphone, Store,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useLiveRefresh, sameOr } from '../lib/useLiveRefresh';
import { formatRM, COURIERS, timeAgo } from '../lib/constants';
import EditListingModal from '../components/listings/EditListingModal';
import Modal from '../components/ui/Modal';
import Alert from '../components/ui/Alert';
import ImpactCard from '../components/ui/ImpactCard';
import { Stars } from '../components/ui/Stars';
import { formatDate } from '../components/ui/DataTable';
import { StatusBadge, StatCard, Tabs, EmptyState, RowSkeleton, PageHeader } from '../components/ui/Dashboard';

const TAB_KEYS = ['listings', 'offers', 'sales', 'reviews'];

export default function SellerDashboard() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [listings, setListings] = useState([]);
  const [offers,   setOffers]   = useState([]);
  const [sales,    setSales]    = useState([]);
  const [profile,  setProfile]  = useState(null);
  const [reviews,  setReviews]  = useState([]);
  const [impact,   setImpact]   = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(null);
  const [shipping, setShipping] = useState(null);
  const [loading,  setLoading]  = useState(true);
  const tab = TAB_KEYS.includes(params.get('tab')) ? params.get('tab') : 'listings';
  const setTab = (t) => setParams(t === 'listings' ? {} : { tab: t }, { replace: true });

  useEffect(() => {
    Promise.all([
      api.get('/api/listings/mine').then(r => r.data || []).catch(() => []),
      api.get('/api/checkout/sales').then(r => r.data || []).catch(() => []),
      api.get('/api/profile/me').then(r => r.data).catch(() => null),
    ]).then(([l, s, p]) => {
      setListings(l); setSales(s); setProfile(p);
      if (p?.uid) api.get(`/api/orders/reviews/seller/${p.uid}`).then(r => setReviews(r.data || [])).catch(() => {});
    }).finally(() => setLoading(false));
    api.get('/api/stats/impact?mine=1').then(r => setImpact(r.mine?.asSeller)).catch(() => {});
  }, []);

  // new offers and orders appear without refreshing the page (offers reload when listings change)
  useLiveRefresh(() => {
    api.get('/api/listings/mine').then(r => setListings(sameOr(r.data || []))).catch(() => {});
    api.get('/api/checkout/sales').then(r => setSales(sameOr(r.data || []))).catch(() => {});
    const ids = listings.filter(l => l.status === 'active').map(l => l.id);
    Promise.all(ids.map(id => api.get(`/api/offers/listing/${id}`)
      .then(r => (r.data || []).map(o => ({ ...o, listingTitle: listings.find(l => l.id === id)?.title }))).catch(() => null)))
      .then(res => { if (!res.includes(null)) setOffers(sameOr(res.flat())); });
  });

  useEffect(() => {
    const ids = listings.filter(l => l.status === 'active').map(l => l.id);
    if (!ids.length) { setOffers([]); return; }
    Promise.all(ids.map(id =>
      api.get(`/api/offers/listing/${id}`)
        .then(r => (r.data || []).map(o => ({ ...o, listingTitle: listings.find(l => l.id === id)?.title })))
        .catch(() => [])
    )).then(res => setOffers(res.flat()));
  }, [listings]);

  async function removeListing(id) {
    try {
      await api.delete(`/api/listings/${id}`);
      setListings(l => l.map(x => x.id === id ? { ...x, status: 'removed' } : x));
      window.showToast?.('Listing removed.');
    } catch (err) { window.showToast?.(err.message || 'Could not remove the listing.'); }
    finally { setConfirmRemove(null); }
  }

  async function respondOffer(id, status, counterAmount) {
    try {
      const res = await api.patch(`/api/offers/${id}`, { status, ...(counterAmount && { counterAmount: Number(counterAmount) }) });
      setOffers(o => o.map(x => x.id === id ? { ...x, ...(res?.data || { status }) } : x));
      window.showToast?.(status === 'accepted' ? 'Offer accepted. The buyer can now pay.' : status === 'rejected' ? 'Offer rejected.' : 'Counter-offer sent.');
    } catch (err) { window.showToast?.(err.message || 'Could not update the offer.'); }
  }

  const pendingOffers  = offers.filter(o => ['pending', 'buyer_countered'].includes(o.status)).length;
  const sold           = sales.filter(o => ['paid', 'shipped', 'completed'].includes(o.status));
  const totalRevenue   = sold.reduce((s, o) => s + Number(o.amount || 0), 0);
  const toShip         = sales.filter(o => o.status === 'paid').length;
  const totalViews     = listings.reduce((n, l) => n + (l.views || 0), 0);
  const activeListings = listings.filter(l => l.status === 'active').length;

  const TABS = [
    { key: 'listings', label: 'My listings',     icon: Package,   count: listings.length },
    { key: 'offers',   label: 'Offers received', icon: Handshake, count: pendingOffers, alert: pendingOffers > 0 },
    { key: 'sales',    label: 'Sales',           icon: Receipt,   count: sales.length, alert: toShip > 0 },
    { key: 'reviews',  label: 'Reviews',         icon: Star,      count: reviews.length },
  ];

  return (
    <div className="container-page py-8 md:py-10">
      <PageHeader eyebrow="Seller dashboard" title="Your shop" subtitle={user?.email}
        action={<div className="flex gap-2 flex-wrap">
          {profile?.username && <Link to={`/sellers/${profile.username}`} className="btn-outline no-underline"><Store size={16} /> View public shop</Link>}
          <Link to="/sell" className="btn-primary no-underline"><Plus size={16} /> New listing</Link>
        </div>} />

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-5 mb-4">
        <StatCard icon={Package}   label="Active listings" value={activeListings} hint={`${listings.length} in total`} />
        <StatCard icon={Eye}       label="Total views"     value={totalViews.toLocaleString('en-MY')} />
        <StatCard icon={Handshake} label="Pending offers"  value={pendingOffers} hint={pendingOffers ? 'Waiting for your response' : undefined} />
        <StatCard icon={Wallet}    label="Revenue"         value={formatRM(totalRevenue)} hint={toShip ? `${toShip} order${toShip > 1 ? 's' : ''} to ship` : `${sold.length} sale${sold.length !== 1 ? 's' : ''}`} />
        <StatCard icon={Star}      label="Seller rating"   value={profile?.ratingCount ? `${profile.ratingAvg.toFixed(1)} / 5` : '—'} hint={profile?.ratingCount ? `${profile.ratingCount} review${profile.ratingCount > 1 ? 's' : ''}` : 'No reviews yet'} />
      </div>

      <div className="grid gap-4 md:grid-cols-2 mb-8">
        {impact && <ImpactCard impact={impact} label="Your circular impact as a seller" compact />}
        <Link to="/wanted" className="card p-5 flex items-center gap-4 no-underline hover:shadow-piecen-md transition-shadow">
          <span className="cat-icon w-11 h-11"><Megaphone size={20} /></span>
          <span className="min-w-0">
            <span className="block text-sm font-medium" style={{ color: 'var(--brown-mid)' }}>Wanted board</span>
            <span className="block text-lg font-bold">See what buyers are looking for</span>
          </span>
          <ArrowRight size={18} className="ml-auto flex-shrink-0" />
        </Link>
      </div>

      <Tabs tabs={TABS} value={tab} onChange={setTab} />

      <div className="pt-6">
        {loading ? <RowSkeleton /> : <>
          {tab === 'listings' && (listings.length === 0
            ? <EmptyState icon={Package} title="You have no listings yet" text="Create your first listing for a whole toy or a spare part."
                action={<Link to="/sell" className="btn-primary no-underline"><Plus size={16} /> Create listing</Link>} />
            : <div className="card p-0 overflow-hidden">
                <div className="hidden md:grid grid-cols-[1fr_120px_90px_110px_150px] gap-4 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider border-b"
                  style={{ color: 'var(--brown-mid)', borderColor: 'var(--line)', background: 'var(--milk)' }}>
                  <span>Listing</span><span>Price</span><span>Views</span><span>Status</span><span className="text-right">Actions</span>
                </div>
                {listings.map(l => (
                  <div key={l.id} className="grid grid-cols-[1fr_auto] md:grid-cols-[1fr_120px_90px_110px_150px] gap-x-4 gap-y-2 items-center px-4 py-3 border-b last:border-b-0" style={{ borderColor: 'var(--line)' }}>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 flex-shrink-0 overflow-hidden flex items-center justify-center" style={{ background: 'var(--milk)', borderRadius: 'var(--radius-md)', color: 'var(--brown-lt)' }}>
                        {l.imageUrls?.[0] ? <img src={l.imageUrls[0]} alt="" className="w-full h-full object-cover" /> : <Package size={18} />}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold truncate m-0">{l.title}</p>
                        <p className="text-xs m-0" style={{ color: 'var(--brown-mid)' }}>{l.listingType === 'spare_part' ? 'Spare part' : 'Whole toy'} · {l.brand}{l.series ? ` · ${l.series}` : ''}</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold md:font-normal text-right md:text-left">{formatRM(l.price)}</span>
                    <span className="hidden md:block text-sm" style={{ color: 'var(--brown-mid)' }}>{l.views || 0}</span>
                    <span className="flex gap-1 flex-wrap"><StatusBadge status={l.status} />{l.reserved && <span className="badge-warning">Reserved</span>}</span>
                    <div className="flex justify-end gap-1">
                      <Link to={`/listings/${l.id}`} className="btn-ghost btn-sm no-underline" title="View" aria-label={`View ${l.title}`}><Eye size={15} /></Link>
                      {l.status === 'active' && <>
                        <button onClick={() => setEditItem(l)} className="btn-ghost btn-sm" title="Edit" aria-label={`Edit ${l.title}`}><Pencil size={15} /></button>
                        <button onClick={() => setConfirmRemove(l)} className="btn-ghost btn-sm" title="Remove" aria-label={`Remove ${l.title}`} style={{ color: 'var(--danger)' }}><Trash2 size={15} /></button>
                      </>}
                    </div>
                  </div>
                ))}
              </div>
          )}

          {tab === 'offers' && (offers.length === 0
            ? <EmptyState icon={Handshake} title="No offers yet" text="Offers from buyers on your negotiable listings will appear here." />
            : <div className="space-y-3">
                {offers.map(o => (
                  <div key={o.id} className="card p-0 overflow-hidden">
                    <div className="flex items-start justify-between gap-4 p-4">
                      <div className="min-w-0">
                        <p className="text-sm truncate m-0" style={{ color: 'var(--brown-mid)' }}>{o.listingTitle}</p>
                        <p className="text-xl font-bold m-0">{formatRM(o.offerAmount)}</p>
                        {o.message && <p className="text-sm italic m-0 mt-1" style={{ color: 'var(--brown-mid)' }}>“{o.message}”</p>}
                      </div>
                      <StatusBadge status={o.status} />
                    </div>
                    {['pending', 'buyer_countered'].includes(o.status) && <OfferActions offer={o} onRespond={respondOffer} />}
                    {o.status === 'countered' && <Strip><Clock size={14} /> You countered with {formatRM(o.counterAmount)}. Waiting for the buyer.</Strip>}
                    {o.status === 'accepted' && <Strip><CheckCircle2 size={14} style={{ color: 'var(--success)' }} /> Price agreed at {formatRM(o.agreedPrice || o.offerAmount)}. Waiting for the buyer to pay.</Strip>}
                  </div>
                ))}
              </div>
          )}

          {tab === 'sales' && (sales.length === 0
            ? <EmptyState icon={Receipt} title="No sales yet" text="Completed purchases of your listings will appear here." />
            : <div className="space-y-3">
                {sales.map(o => (
                  <div key={o.id} className="card p-0 overflow-hidden">
                    <div className="p-4 flex items-center gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold truncate m-0">{o.listingTitle || 'Order'}</p>
                        <p className="text-sm m-0 mt-0.5" style={{ color: 'var(--brown-mid)' }}>
                          {[formatRM(o.amount), o.voucherCode && `Voucher ${o.voucherCode}`, formatDate(o.createdAt), o.simulated && 'Demo payment'].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                      <StatusBadge status={o.status} labels={{ completed: 'Delivered' }} />
                      {o.listingId && <Link to={`/listings/${o.listingId}`} className="btn-ghost btn-sm no-underline" aria-label="View listing"><ArrowRight size={16} /></Link>}
                    </div>
                    {o.status === 'paid' && (
                      <div className="px-4 py-3 border-t flex items-center justify-between gap-3 flex-wrap" style={{ background: 'var(--butter-soft)', borderColor: '#F5DC8E' }}>
                        <span className="text-sm">Paid. Please ship this item and add the tracking number.</span>
                        <button onClick={() => setShipping(o)} className="btn-primary btn-sm"><Truck size={14} /> Mark as shipped</button>
                      </div>
                    )}
                    {o.status === 'shipped' && <Strip><Truck size={14} /> Shipped via {o.courier} <span className="font-mono">{o.trackingNumber}</span>. Waiting for the buyer to confirm receipt.</Strip>}
                    {o.status === 'completed' && <Strip><CheckCircle2 size={14} style={{ color: 'var(--success)' }} /> Delivered{o.reviewed ? ' and reviewed by the buyer.' : '.'}</Strip>}
                  </div>
                ))}
              </div>
          )}

          {tab === 'reviews' && (reviews.length === 0
            ? <EmptyState icon={Star} title="No reviews yet" text="Buyers can rate you after they confirm they received their order." />
            : <div className="space-y-3 max-w-3xl">
                {reviews.map(r => (
                  <div key={r.orderId} className="card p-4">
                    <div className="flex items-center justify-between gap-3">
                      <Stars value={r.rating} count={1} showCount={false} />
                      <span className="text-xs" style={{ color: 'var(--brown-lt)' }}>{timeAgo(r.createdAt)}</span>
                    </div>
                    {r.comment && <p className="text-sm mt-2 mb-0">{r.comment}</p>}
                    <p className="text-xs mt-2 mb-0" style={{ color: 'var(--brown-mid)' }}>{r.buyerName} · {r.listingTitle}</p>
                  </div>
                ))}
              </div>
          )}
        </>}
      </div>

      {editItem && <EditListingModal listing={editItem} onClose={() => setEditItem(null)} onSaved={u => setListings(l => l.map(x => x.id === u.id ? { ...x, ...u } : x))} />}
      {shipping && <ShipModal order={shipping} onClose={() => setShipping(null)} onShipped={u => { setSales(s => s.map(x => x.id === u.id ? u : x)); setShipping(null); }} />}

      {confirmRemove && (
        <Modal title="Remove this listing?" size="sm" onClose={() => setConfirmRemove(null)}
          footer={<>
            <button onClick={() => setConfirmRemove(null)} className="btn-outline">Cancel</button>
            <button onClick={() => removeListing(confirmRemove.id)} className="btn-danger"><Trash2 size={15} /> Remove</button>
          </>}>
          <p className="text-sm m-0" style={{ color: 'var(--brown-mid)' }}>“{confirmRemove.title}” will no longer be visible to buyers. Pending offers on it will not be completed.</p>
        </Modal>
      )}
    </div>
  );
}

function ShipModal({ order, onClose, onShipped }) {
  const [courier, setCourier] = useState(COURIERS[0]);
  const [trackingNumber, setTracking] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (trackingNumber.trim().length < 4) return setError('Please enter a valid tracking number.');
    setSaving(true); setError('');
    try {
      const r = await api.patch(`/api/orders/${order.id}/ship`, { courier, trackingNumber: trackingNumber.trim() });
      window.showToast?.('Marked as shipped. The buyer has been notified.');
      onShipped(r.data);
    } catch (err) { setError(err.message); setSaving(false); }
  }

  return (
    <Modal title="Mark as shipped" description={order.listingTitle} onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
        <button type="submit" form="ship-form" disabled={saving} className="btn-primary"><Truck size={15} /> {saving ? 'Saving…' : 'Confirm shipment'}</button>
      </>}>
      <form id="ship-form" onSubmit={submit} className="space-y-4">
        <Alert type="error">{error}</Alert>
        <div>
          <label htmlFor="ship-courier" className="label">Courier</label>
          <select id="ship-courier" className="input" value={courier} onChange={e => setCourier(e.target.value)}>
            {COURIERS.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="ship-tracking" className="label">Tracking number</label>
          <input id="ship-tracking" className="input font-mono uppercase" maxLength={60} placeholder="e.g. ER123456789MY" value={trackingNumber} onChange={e => setTracking(e.target.value.toUpperCase())} />
        </div>
      </form>
    </Modal>
  );
}

function OfferActions({ offer, onRespond }) {
  const [counter, setCounter] = useState('');
  const [mode, setMode] = useState('');
  return (
    <div className="px-4 py-3 border-t" style={{ background: 'var(--milk)', borderColor: 'var(--line)' }}>
      {offer.status === 'buyer_countered' && <p className="text-sm m-0 mb-2.5">The buyer sent a new offer of <strong>{formatRM(offer.offerAmount)}</strong>.</p>}
      <div className="flex flex-wrap gap-2 items-center">
        <button onClick={() => onRespond(offer.id, 'accepted')} className="btn-primary btn-sm"><CheckCircle2 size={14} /> Accept</button>
        <button onClick={() => setMode(m => m === 'counter' ? '' : 'counter')} className="btn-outline btn-sm"><Repeat size={14} /> Counter</button>
        <button onClick={() => onRespond(offer.id, 'rejected')} className="btn-danger btn-sm"><XCircle size={14} /> Reject</button>
      </div>
      {mode === 'counter' && (
        <div className="flex gap-2 items-center mt-3">
          <input type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="Counter price (RM)" aria-label="Counter price"
            value={counter} onChange={e => setCounter(e.target.value)} className="input flex-1 py-2" />
          <button disabled={!counter} onClick={() => { onRespond(offer.id, 'countered', counter); setMode(''); setCounter(''); }} className="btn-primary btn-sm">Send counter</button>
        </div>
      )}
    </div>
  );
}

function Strip({ children }) {
  return (
    <div className="px-4 py-2.5 border-t text-xs flex items-center gap-2 flex-wrap" style={{ background: 'var(--milk)', borderColor: 'var(--line)', color: 'var(--brown-mid)' }}>
      {children}
    </div>
  );
}
