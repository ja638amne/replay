import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search, Handshake, ShoppingBag, Bell, Plus, Sparkles, Clock, ArrowRight, Trash2, CheckCircle2, X,
  Heart, Truck, PackageCheck, Star,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useAppData } from '../context/AppDataContext';
import { useLiveRefresh, sameOr } from '../lib/useLiveRefresh';
import { formatRM } from '../lib/constants';
import { startCheckout } from '../lib/checkout';
import WTBForm from '../components/wtb/WTBForm';
import ListingCard from '../components/listings/ListingCard';
import Modal from '../components/ui/Modal';
import Alert from '../components/ui/Alert';
import ImpactCard from '../components/ui/ImpactCard';
import { StarInput } from '../components/ui/Stars';
import { formatDate } from '../components/ui/DataTable';
import { StatusBadge, StatCard, Tabs, EmptyState, RowSkeleton, PageHeader } from '../components/ui/Dashboard';

const BUYER_LABELS = { buyer_countered: 'You countered' };
const TAB_KEYS = ['offers', 'orders', 'saved', 'alerts'];

export default function BuyerDashboard() {
  const { user, role } = useAuth();
  const { wishlistIds } = useAppData();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [orders,  setOrders]  = useState([]);
  const [offers,  setOffers]  = useState([]);
  const [alerts,  setAlerts]  = useState([]);
  const [saved,   setSaved]   = useState(null);
  const [impact,  setImpact]  = useState(null);
  const [showWTB, setShowWTB] = useState(false);
  const [paying,  setPaying]  = useState(null);
  const [reviewing, setReviewing] = useState(null);
  const [loading, setLoading] = useState(true);
  const tab = TAB_KEYS.includes(params.get('tab')) ? params.get('tab') : 'offers';
  // keep ?view=buying when a seller is using their Buying view
  const setTab = (t) => {
    const next = params.get('view') === 'buying' ? { view: 'buying' } : {};
    if (t !== 'offers') next.tab = t;
    setParams(next, { replace: true });
  };

  const loadOrders = () => api.get('/api/checkout/orders').then(r => setOrders(r.data || [])).catch(() => {});

  useEffect(() => {
    Promise.all([
      api.get('/api/checkout/orders').then(r => r.data || []).catch(() => []),
      api.get('/api/offers/mine').then(r => r.data || []).catch(() => []),
      api.get('/api/wtb').then(r => r.data || []).catch(() => []),
    ]).then(([o, of, a]) => { setOrders(o); setOffers(of); setAlerts(a); })
      .finally(() => setLoading(false));
    api.get('/api/stats/impact?mine=1').then(r => setImpact(r.mine?.asBuyer)).catch(() => {});
  }, []);

  // new matches, offer replies and order updates appear without refreshing the page
  useLiveRefresh(() => {
    api.get('/api/checkout/orders').then(r => setOrders(sameOr(r.data || []))).catch(() => {});
    api.get('/api/offers/mine').then(r => setOffers(sameOr(r.data || []))).catch(() => {});
    api.get('/api/wtb').then(r => setAlerts(sameOr(r.data || []))).catch(() => {});
  });

  // Wishlist reloads whenever its membership changes (e.g. un-saving from a card).
  useEffect(() => {
    if (tab !== 'saved') return;
    api.get('/api/me/wishlist').then(r => setSaved(r.data || [])).catch(() => setSaved([]));
  }, [tab, wishlistIds.length]);

  async function acceptCounter(offerId, counterAmount) {
    try {
      const res = await api.patch(`/api/offers/${offerId}/buyer`, { action: 'accept' });
      setOffers(prev => prev.map(o => o.id === offerId ? { ...o, ...res.data } : o));
      window.showToast?.(`Counter-offer of ${formatRM(counterAmount)} accepted. You can now pay.`);
    } catch (err) { window.showToast?.(err.message || 'Could not accept the counter-offer.'); }
  }

  async function sendNewCounter(offerId, amount) {
    try {
      const res = await api.patch(`/api/offers/${offerId}/buyer`, { action: 'counter', offerAmount: Number(amount) });
      setOffers(prev => prev.map(o => o.id === offerId ? { ...o, ...res.data } : o));
      window.showToast?.('Your new offer has been sent to the seller.');
    } catch (err) { window.showToast?.(err.message || 'Could not send your offer.'); }
  }

  async function payNow(offer) {
    setPaying(offer.id);
    try { await startCheckout([offer.listingId], null, navigate); }
    catch (err) { window.showToast?.(err.message || 'Payment could not be started.'); setPaying(null); }
  }

  async function markReceived(order) {
    try {
      const r = await api.patch(`/api/orders/${order.id}/receive`);
      setOrders(list => list.map(o => o.id === order.id ? r.data : o));
      window.showToast?.('Thank you. The order is now complete. Please rate the seller.');
      setReviewing(r.data);
    } catch (err) { window.showToast?.(err.message); }
  }

  async function deactivateAlert(id) {
    try {
      await api.delete(`/api/wtb/${id}`);
      setAlerts(a => a.filter(x => x.id !== id));
      window.showToast?.('Alert removed.');
    } catch (err) { window.showToast?.(err.message || 'Could not remove the alert.'); }
  }

  const unreadMatches = alerts.flatMap(a =>
    (a.matches || []).filter(m => !m.isRead).map(m => ({ ...m, alertLabel: a.partName || a.parentToy || a.description || 'item' }))
  );
  const actionOffers = offers.filter(o => ['pending', 'countered', 'accepted', 'buyer_countered'].includes(o.status));
  const pastOffers   = offers.filter(o => ['rejected', 'completed'].includes(o.status));
  const needsAction  = offers.filter(o => ['countered', 'accepted'].includes(o.status)).length;
  const toReceive    = orders.filter(o => o.status === 'shipped').length;
  const displayName  = user?.displayName || user?.email?.split('@')[0] || 'there';

  const TABS = [
    { key: 'offers', label: 'Offers',    icon: Handshake,   count: actionOffers.length, alert: needsAction > 0 },
    { key: 'orders', label: 'My orders', icon: ShoppingBag, count: orders.length, alert: toReceive > 0 },
    { key: 'saved',  label: 'Saved',     icon: Heart,       count: wishlistIds.length },
    { key: 'alerts', label: 'Want-to-Buy alerts', icon: Bell, count: alerts.length, alert: unreadMatches.length > 0 },
  ];

  return (
    <div className="container-page py-8 md:py-10">
      <PageHeader eyebrow={role === 'seller' ? 'Buying' : 'Buyer dashboard'}
        title={role === 'seller' ? 'Your purchases' : `Welcome back, ${displayName}`}
        subtitle={role === 'seller' ? 'Offers you made, things you bought, saved items and Want-to-Buy alerts.' : 'Track your offers, orders, saved items and Want-to-Buy alerts.'}
        action={<Link to="/listings" className="btn-primary no-underline"><Search size={16} /> Browse listings</Link>} />

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-4">
        <StatCard icon={Handshake}   label="Active offers" value={actionOffers.length} hint={needsAction ? `${needsAction} need your action` : 'No action needed'} />
        <StatCard icon={ShoppingBag} label="Orders" value={orders.length} hint={toReceive ? `${toReceive} on the way` : undefined} />
        <StatCard icon={Heart}       label="Saved items" value={wishlistIds.length} />
        <StatCard icon={Bell}        label="WTB alerts" value={alerts.length} hint={unreadMatches.length ? `${unreadMatches.length} new match${unreadMatches.length > 1 ? 'es' : ''}` : undefined} />
      </div>
      {impact && impact.itemsRehomed > 0 && <div className="mb-8"><ImpactCard impact={impact} label="Your circular impact as a buyer" /></div>}
      {!(impact && impact.itemsRehomed > 0) && <div className="mb-8" />}

      {!loading && unreadMatches.length > 0 && (
        <section className="mb-8 p-4 border" style={{ background: 'var(--butter-soft)', borderColor: '#F5DC8E', borderRadius: 'var(--radius-lg)' }} aria-label="New matches">
          <p className="text-sm font-semibold flex items-center gap-2 mt-0 mb-3"><Sparkles size={16} style={{ color: 'var(--butter-deep)' }} /> New matches for your alerts</p>
          <div className="grid gap-2 md:grid-cols-2">
            {unreadMatches.map(m => (
              <div key={m.id} className="flex items-center justify-between gap-3 p-3" style={{ background: 'var(--surface)', borderRadius: 'var(--radius-md)' }}>
                <div className="min-w-0">
                  <p className="text-xs m-0" style={{ color: 'var(--brown-mid)' }}>Alert: {m.alertLabel}{m.score ? ` · ${Math.round(m.score * 100)}% match` : ''}</p>
                  <p className="text-sm font-semibold truncate m-0">{m.listing?.title || 'Matched listing'}</p>
                  {m.listing?.price != null && <p className="text-sm m-0">{formatRM(m.listing.price)}</p>}
                </div>
                {m.listing?.id && <Link to={`/listings/${m.listing.id}`} className="btn-primary btn-sm no-underline">View</Link>}
              </div>
            ))}
          </div>
        </section>
      )}

      <Tabs tabs={TABS} value={tab} onChange={setTab} />

      <div className="pt-6">
        {loading ? <RowSkeleton /> : <>
          {tab === 'offers' && (
            actionOffers.length === 0 && pastOffers.length === 0
              ? <EmptyState icon={Handshake} title="No offers yet" text="Find a negotiable listing and send the seller an offer."
                  action={<Link to="/listings" className="btn-outline no-underline">Browse listings</Link>} />
              : <div className="space-y-3">
                  {actionOffers.map(o => <OfferCard key={o.id} offer={o} onAcceptCounter={acceptCounter} onNewCounter={sendNewCounter} onPayNow={payNow} paying={paying} />)}
                  {pastOffers.length > 0 && <>
                    <p className="text-xs font-semibold uppercase tracking-wider pt-4 mb-1" style={{ color: 'var(--brown-mid)' }}>Past offers</p>
                    {pastOffers.map(o => <Row key={o.id} title={o.listingTitle || 'Offer'} meta={formatRM(o.offerAmount)} status={o.status} to={o.listingId && `/listings/${o.listingId}`} />)}
                  </>}
                </div>
          )}

          {tab === 'orders' && (
            orders.length === 0
              ? <EmptyState icon={ShoppingBag} title="No orders yet" text="Items you buy will appear here with their delivery status."
                  action={<Link to="/listings" className="btn-outline no-underline">Browse listings</Link>} />
              : <div className="space-y-3">{orders.map(o => <OrderCard key={o.id} order={o} onReceived={markReceived} onReview={setReviewing} />)}</div>
          )}

          {tab === 'saved' && (
            saved === null ? <RowSkeleton />
              : saved.length === 0
                ? <EmptyState icon={Heart} title="No saved items" text="Tap the heart on any listing to save it for later." action={<Link to="/listings" className="btn-outline no-underline">Browse listings</Link>} />
                : <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">{saved.map(l => <ListingCard key={l.id} listing={l} />)}</div>
          )}

          {tab === 'alerts' && (
            <>
              <div className="flex justify-between items-center mb-3 gap-3 flex-wrap">
                <Link to="/wanted" className="text-sm font-semibold underline" style={{ color: 'var(--brown-mid)' }}>See what other collectors want</Link>
                <button onClick={() => setShowWTB(true)} className="btn-primary"><Plus size={16} /> New alert</button>
              </div>
              {alerts.length === 0
                ? <EmptyState icon={Bell} title="No Want-to-Buy alerts" text="Create an alert for the toy or part you are missing and we will email you when it is listed." />
                : <div className="space-y-3">{alerts.map(a => <AlertCard key={a.id} alert={a} onRemove={deactivateAlert} />)}</div>}
            </>
          )}
        </>}
      </div>

      {showWTB && <WTBForm onClose={() => setShowWTB(false)} onCreated={() => api.get('/api/wtb').then(r => setAlerts(r.data || []))} />}
      {reviewing && <ReviewModal order={reviewing} onClose={() => setReviewing(null)} onDone={() => { setReviewing(null); loadOrders(); }} />}
    </div>
  );
}

const STEPS = [
  { key: 'paid', label: 'Paid', icon: CheckCircle2 },
  { key: 'shipped', label: 'Shipped', icon: Truck },
  { key: 'completed', label: 'Received', icon: PackageCheck },
];

function OrderCard({ order: o, onReceived, onReview }) {
  const idx = STEPS.findIndex(s => s.key === o.status);
  return (
    <div className="card p-0 overflow-hidden">
      <div className="flex items-center gap-4 p-4">
        <div className="flex-1 min-w-0">
          <p className="font-semibold truncate m-0">{o.listingTitle || 'Order'}</p>
          <p className="text-sm m-0 mt-0.5" style={{ color: 'var(--brown-mid)' }}>
            {[formatRM(o.amount), o.sellerName && `from ${o.sellerName}`, formatDate(o.createdAt), o.simulated && 'Demo payment'].filter(Boolean).join(' · ')}
          </p>
        </div>
        <StatusBadge status={o.status} labels={{ completed: 'Received' }} />
        {o.listingId && <Link to={`/listings/${o.listingId}`} className="btn-ghost btn-sm no-underline" aria-label="View listing"><ArrowRight size={16} /></Link>}
      </div>
      {idx >= 0 && (
        <div className="px-4 pb-4">
          <ol className="flex items-center gap-2 list-none m-0 p-0" aria-label="Order progress">
            {STEPS.map((s, i) => (
              <li key={s.key} className="flex items-center gap-2 flex-1 last:flex-none">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap" style={{ color: i <= idx ? 'var(--brown)' : 'var(--brown-lt)' }}>
                  <s.icon size={15} style={{ color: i <= idx ? 'var(--success)' : 'var(--brown-lt)' }} /> {s.label}
                </span>
                {i < STEPS.length - 1 && <span className="h-0.5 flex-1" style={{ background: i < idx ? 'var(--success)' : 'var(--line)' }} />}
              </li>
            ))}
          </ol>
          {o.status === 'shipped' && o.trackingNumber && (
            <p className="text-xs mt-3 mb-0" style={{ color: 'var(--brown-mid)' }}>Tracking: <strong>{o.courier}</strong> <span className="font-mono">{o.trackingNumber}</span></p>
          )}
        </div>
      )}
      {(o.status === 'shipped' || (o.status === 'completed' && !o.reviewed) || o.status === 'paid') && (
        <div className="px-4 py-3 border-t flex items-center justify-between gap-3 flex-wrap" style={{ background: 'var(--milk)', borderColor: 'var(--line)' }}>
          {o.status === 'paid' && <span className="text-xs inline-flex items-center gap-1.5" style={{ color: 'var(--brown-mid)' }}><Clock size={14} /> Waiting for the seller to ship.</span>}
          {o.status === 'shipped' && <>
            <span className="text-xs" style={{ color: 'var(--brown-mid)' }}>Confirm once the item has arrived in good condition.</span>
            <button onClick={() => onReceived(o)} className="btn-primary btn-sm"><PackageCheck size={14} /> I received it</button>
          </>}
          {o.status === 'completed' && !o.reviewed && <>
            <span className="text-xs" style={{ color: 'var(--brown-mid)' }}>How was your experience with this seller?</span>
            <button onClick={() => onReview(o)} className="btn-outline btn-sm"><Star size={14} /> Rate seller</button>
          </>}
        </div>
      )}
    </div>
  );
}

function ReviewModal({ order, onClose, onDone }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!rating) return setError('Please choose a star rating.');
    setSaving(true); setError('');
    try {
      await api.post(`/api/orders/${order.id}/review`, { rating, comment: comment.trim() });
      window.showToast?.('Thank you for your review.');
      onDone();
    } catch (err) { setError(err.message); setSaving(false); }
  }

  return (
    <Modal title={`Rate ${order.sellerName || 'the seller'}`} description={order.listingTitle} onClose={onClose}
      footer={<>
        <button type="button" onClick={onClose} className="btn-outline">Later</button>
        <button type="submit" form="review-form" disabled={saving} className="btn-primary">{saving ? 'Submitting…' : 'Submit review'}</button>
      </>}>
      <form id="review-form" onSubmit={submit} className="space-y-4">
        <Alert type="error">{error}</Alert>
        <div><span className="label">Your rating</span><StarInput value={rating} onChange={setRating} /></div>
        <div>
          <label htmlFor="review-comment" className="label">Comment <span className="font-normal" style={{ color: 'var(--brown-lt)' }}>(optional)</span></label>
          <textarea id="review-comment" rows={3} maxLength={500} className="input resize-y" placeholder="Was the item as described? How was the packaging and communication?"
            value={comment} onChange={e => setComment(e.target.value)} />
        </div>
        <p className="text-xs m-0" style={{ color: 'var(--brown-mid)' }}>Your review is public and shows your display name.</p>
      </form>
    </Modal>
  );
}

function Row({ title, meta, status, to }) {
  return (
    <div className="card p-4 flex items-center gap-4">
      <div className="flex-1 min-w-0">
        <p className="font-semibold truncate m-0">{title}</p>
        {meta && <p className="text-sm m-0 mt-0.5" style={{ color: 'var(--brown-mid)' }}>{meta}</p>}
      </div>
      <StatusBadge status={status} labels={BUYER_LABELS} />
      {to && <Link to={to} className="btn-ghost btn-sm no-underline" aria-label={`View ${title}`}><ArrowRight size={16} /></Link>}
    </div>
  );
}

function AlertCard({ alert: a, onRemove }) {
  const details = [a.listingType === 'whole_toy' ? 'Whole toy' : 'Spare part', a.brand, a.parentToy, a.maxBudget ? `up to ${formatRM(a.maxBudget)}` : null].filter(Boolean);
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold m-0">{a.partName || a.parentToy || a.description || 'Any matching item'}</p>
          <p className="text-sm m-0 mt-0.5" style={{ color: 'var(--brown-mid)' }}>{details.join(' · ')}</p>
        </div>
        <button onClick={() => onRemove(a.id)} className="btn-ghost btn-sm" aria-label="Remove alert"><Trash2 size={15} /> Remove</button>
      </div>
      {a.matches?.length > 0 && (
        <div className="mt-3 pt-3 border-t space-y-2" style={{ borderColor: 'var(--line)' }}>
          <p className="text-xs font-semibold m-0" style={{ color: 'var(--brown-mid)' }}>{a.matches.length} match{a.matches.length > 1 ? 'es' : ''}</p>
          {a.matches.map(m => (
            <div key={m.id} className="flex items-center justify-between gap-3 text-sm px-3 py-2"
              style={{ background: m.isRead ? 'var(--milk)' : 'var(--butter-soft)', borderRadius: 'var(--radius-md)' }}>
              <span className="truncate">
                {m.listing?.title || 'Match'}{m.listing?.price != null ? ` · ${formatRM(m.listing.price)}` : ''}
                {m.score ? <span className="text-xs" style={{ color: 'var(--brown-mid)' }}> · {Math.round(m.score * 100)}% match</span> : null}
                {m.listing?.status && m.listing.status !== 'active' && <span className="text-xs" style={{ color: 'var(--danger)' }}> · {m.listing.status}</span>}
              </span>
              {m.listing?.id && <Link to={`/listings/${m.listing.id}`} className="text-sm font-semibold underline flex-shrink-0">View</Link>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function OfferCard({ offer: o, onAcceptCounter, onNewCounter, onPayNow, paying }) {
  const [counterInput, setCounterInput] = useState('');
  const [showInput, setShowInput] = useState(false);
  const agreed = Number(o.agreedPrice || o.offerAmount);

  return (
    <div className="card p-0 overflow-hidden">
      <div className="flex items-center gap-4 p-4">
        <div className="flex-1 min-w-0">
          <p className="text-sm truncate m-0" style={{ color: 'var(--brown-mid)' }}>{o.listingTitle || 'Offer'}</p>
          <p className="text-xl font-bold m-0">{formatRM(o.offerAmount)}</p>
          {o.message && <p className="text-xs italic m-0 mt-0.5" style={{ color: 'var(--brown-mid)' }}>“{o.message}”</p>}
        </div>
        <StatusBadge status={o.status} labels={BUYER_LABELS} />
        {o.listingId && <Link to={`/listings/${o.listingId}`} className="btn-ghost btn-sm no-underline" aria-label="View listing"><ArrowRight size={16} /></Link>}
      </div>

      {(o.status === 'pending' || o.status === 'buyer_countered') && <Strip><Clock size={14} /> Waiting for the seller to respond.</Strip>}

      {o.status === 'countered' && (
        <div className="px-4 py-3 border-t" style={{ background: 'var(--butter-soft)', borderColor: '#F5DC8E' }}>
          <p className="text-sm m-0 mb-2.5">The seller countered with <strong>{formatRM(o.counterAmount)}</strong>.</p>
          {!showInput ? (
            <div className="flex gap-2 flex-wrap">
              <button onClick={() => onAcceptCounter(o.id, o.counterAmount)} className="btn-primary btn-sm"><CheckCircle2 size={14} /> Accept {formatRM(o.counterAmount)}</button>
              <button onClick={() => setShowInput(true)} className="btn-outline btn-sm">Send a new price</button>
            </div>
          ) : (
            <div className="flex gap-2 items-center">
              <input type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="Your price (RM)" aria-label="Your new offer"
                value={counterInput} onChange={e => setCounterInput(e.target.value)} className="input flex-1 py-2" />
              <button onClick={() => { onNewCounter(o.id, counterInput); setShowInput(false); setCounterInput(''); }} disabled={!counterInput} className="btn-primary btn-sm">Send</button>
              <button onClick={() => setShowInput(false)} className="btn-ghost btn-sm" aria-label="Cancel"><X size={14} /></button>
            </div>
          )}
        </div>
      )}

      {o.status === 'accepted' && (
        <div className="px-4 py-3 border-t flex items-center justify-between flex-wrap gap-3" style={{ background: '#ECFDF3', borderColor: '#ABEFC6' }}>
          <p className="text-sm m-0">Price agreed: <strong>{formatRM(agreed)}</strong></p>
          <button onClick={() => onPayNow(o)} disabled={paying === o.id} className="btn-primary">{paying === o.id ? 'Opening checkout…' : `Pay ${formatRM(agreed)}`}</button>
        </div>
      )}
    </div>
  );
}

function Strip({ children }) {
  return (
    <div className="px-4 py-2.5 border-t text-xs flex items-center gap-2" style={{ background: 'var(--milk)', borderColor: 'var(--line)', color: 'var(--brown-mid)' }}>
      {children}
    </div>
  );
}
