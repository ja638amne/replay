import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus, Store, Truck, Handshake, Package, Wallet, Star, Megaphone, Users, Wrench, Eye, ImageOff, ArrowRight,
  CheckCircle2, BookOpen, ShieldCheck, ShoppingBag,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useLiveRefresh, sameOr } from '../lib/useLiveRefresh';
import { formatRM, timeAgo } from '../lib/constants';
import { StatCard, PageHeader, RowSkeleton } from '../components/ui/Dashboard';

/**
 * Seller Hub: the signed-in home for seller accounts (buyers get the shopping Home instead).
 * Business view first: what needs doing today, how the shop is performing, and what buyers are asking for.
 */
export default function SellerHub() {
  const { user } = useAuth();
  const [listings, setListings] = useState(null);
  const [sales, setSales]       = useState([]);
  const [profile, setProfile]   = useState(null);
  const [offers, setOffers]     = useState([]);
  const [wanted, setWanted]     = useState(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      api.get('/api/listings/mine').then(r => r.data || []).catch(() => []),
      api.get('/api/checkout/sales').then(r => r.data || []).catch(() => []),
      api.get('/api/profile/me').then(r => r.data).catch(() => null),
    ]).then(([l, s, p]) => { if (!alive) return; setListings(l); setSales(s); setProfile(p); });
    api.get('/api/stats/wanted').then(r => alive && setWanted(r.data || [])).catch(() => alive && setWanted([]));
    return () => { alive = false; };
  }, []);

  // keep "needs doing today" current without a page refresh
  useLiveRefresh(() => {
    api.get('/api/listings/mine').then(r => setListings(sameOr(r.data || []))).catch(() => {});
    api.get('/api/checkout/sales').then(r => setSales(sameOr(r.data || []))).catch(() => {});
  });

  // offers are stored per listing: load them for active listings once those are known
  useEffect(() => {
    const active = (listings || []).filter(l => l.status === 'active');
    if (!active.length) { setOffers([]); return; }
    let alive = true;
    Promise.all(active.map(l => api.get(`/api/offers/listing/${l.id}`).then(r => (r.data || []).map(o => ({ ...o, listingTitle: l.title }))).catch(() => [])))
      .then(res => alive && setOffers(res.flat()));
    return () => { alive = false; };
  }, [listings]);

  const loading = listings === null;
  const stats = useMemo(() => {
    const l = listings || [];
    const sold = sales.filter(o => ['paid', 'shipped', 'completed'].includes(o.status));
    return {
      toShip: sales.filter(o => o.status === 'paid'),
      waitingOffers: offers.filter(o => ['pending', 'buyer_countered'].includes(o.status)),
      active: l.filter(x => x.status === 'active'),
      revenue: sold.reduce((s, o) => s + Number(o.amount || 0), 0),
      soldCount: sold.length,
      views: l.reduce((n, x) => n + (x.views || 0), 0),
      noPhoto: l.filter(x => x.status === 'active' && !x.imageUrls?.length),
    };
  }, [listings, sales, offers]);

  // buyer demand: requests in the seller's own brands first, then the rest
  const myBrands = useMemo(() => new Set((listings || []).map(l => l.brand)), [listings]);
  const demand = useMemo(() => [...(wanted || [])]
    .sort((a, b) => (myBrands.has(b.brand) - myBrands.has(a.brand)) || (b.buyerCount - a.buyerCount))
    .slice(0, 5), [wanted, myBrands]);

  const todo = [
    ...stats.toShip.map(o => ({ key: `ship-${o.id}`, icon: Truck, tone: 'urgent', text: <>Ship <b>{o.listingTitle}</b> to the buyer</>, meta: o.createdAt && `Paid ${timeAgo(o.createdAt)}`, to: '/dashboard?tab=sales', cta: 'Add tracking' })),
    ...stats.waitingOffers.map(o => ({ key: `offer-${o.id}`, icon: Handshake, tone: 'warn', text: <>Reply to an offer of <b>{formatRM(o.offerAmount)}</b> for {o.listingTitle}</>, to: '/dashboard?tab=offers', cta: 'Respond' })),
    ...stats.noPhoto.slice(0, 3).map(l => ({ key: `photo-${l.id}`, icon: ImageOff, tone: 'tip', text: <>Add a photo to <b>{l.title}</b></>, meta: 'Listings with photos sell faster', to: '/dashboard', cta: 'Edit' })),
  ];

  const name = profile?.displayName || user?.displayName || 'there';
  const topListings = [...stats.active].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5);

  return (
    <div className="container-page py-8 md:py-10">
      <PageHeader eyebrow="Seller hub" title={<>Your shop <em>today</em></>} subtitle={`Welcome back, ${name}. Here is what needs your attention.`}
        action={<div className="flex gap-2 flex-wrap">
          <Link to="/sell" className="btn-primary no-underline"><Plus size={16} /> New listing</Link>
          {profile?.username && <Link to={`/sellers/${profile.username}`} className="btn-outline no-underline"><Store size={16} /> View my shop</Link>}
        </div>} />

      {/* key numbers */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-5 mb-6">
        <StatCard icon={Truck}     label="Orders to ship"  value={loading ? '…' : stats.toShip.length} hint={stats.toShip.length ? 'Ship soon to keep buyers happy' : 'Nothing waiting'} />
        <StatCard icon={Handshake} label="Offers waiting"  value={loading ? '…' : stats.waitingOffers.length} hint={stats.waitingOffers.length ? 'Buyers are waiting for you' : 'All answered'} />
        <StatCard icon={Package}   label="Active listings" value={loading ? '…' : stats.active.length} hint={`${stats.views.toLocaleString('en-MY')} total views`} />
        <StatCard icon={Wallet}    label="Revenue"         value={loading ? '…' : formatRM(stats.revenue)} hint={`${stats.soldCount} sale${stats.soldCount !== 1 ? 's' : ''}`} />
        <StatCard icon={Star}      label="Shop rating"     value={profile?.ratingCount ? `${Number(profile.ratingAvg).toFixed(1)} / 5` : '—'} hint={profile?.ratingCount ? `${profile.ratingCount} review${profile.ratingCount > 1 ? 's' : ''}` : 'No reviews yet'} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2 mb-6">
        {/* to-do */}
        <section className="card p-5">
          <HubTitle icon={CheckCircle2} title="To do" count={todo.length} />
          {loading ? <RowSkeleton rows={3} /> : todo.length === 0 ? (
            <div className="hub-empty"><CheckCircle2 size={22} /> <span><b>All caught up.</b> No orders to ship or offers to answer.</span></div>
          ) : (
            <ul className="hub-list">
              {todo.slice(0, 6).map(t => (
                <li key={t.key} className={`hub-row is-${t.tone}`}>
                  <span className="hub-row-icon"><t.icon size={17} /></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm">{t.text}</span>{t.meta && <span className="block text-xs" style={{ color: 'var(--brown-mid)' }}>{t.meta}</span>}</span>
                  <Link to={t.to} className="btn-outline btn-sm no-underline flex-shrink-0">{t.cta}</Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* buyer demand */}
        <section className="card p-5">
          <HubTitle icon={Megaphone} title="Buyer demand" action={<Link to="/wanted" className="text-sm font-semibold no-underline" style={{ color: 'var(--cobalt)' }}>Wanted board <ArrowRight size={14} className="inline" /></Link>} />
          {wanted === null ? <RowSkeleton rows={3} /> : demand.length === 0 ? (
            <div className="hub-empty"><Megaphone size={22} /> <span>No buyer requests yet. They appear here as soon as collectors post them.</span></div>
          ) : (
            <ul className="hub-list">
              {demand.map((r, i) => {
                const title = [r.partName, r.parentToy && (r.partName ? `for ${r.parentToy}` : r.parentToy)].filter(Boolean).join(' ') || `Any ${r.brand || ''} ${r.listingType === 'spare_part' ? 'spare part' : 'toy'}`;
                const q = new URLSearchParams({ type: r.listingType }); if (r.brand) q.set('brand', r.brand); if (r.parentToy) q.set('parent_toy', r.parentToy); if (r.partName) q.set('part_name', r.partName);
                return (
                  <li key={i} className="hub-row">
                    <span className="hub-row-icon"><Wrench size={17} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold truncate">{title.charAt(0).toUpperCase() + title.slice(1)}</span>
                      <span className="block text-xs" style={{ color: 'var(--brown-mid)' }}>
                        {[r.brand, r.maxBudget && `budget up to ${formatRM(r.maxBudget)}`].filter(Boolean).join(' · ')}
                        {myBrands.has(r.brand) && <span className="hub-match">Your brand</span>}
                      </span>
                    </span>
                    <span className="badge-warning flex-shrink-0" title="Buyers waiting"><Users size={12} /> {r.buyerCount}</span>
                    <Link to={`/sell?${q}`} className="btn-primary btn-sm no-underline flex-shrink-0">List it</Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* listings performance */}
      <section className="card p-5 mb-6">
        <HubTitle icon={Eye} title="Your listings" count={stats.active.length}
          action={<Link to="/dashboard" className="text-sm font-semibold no-underline" style={{ color: 'var(--cobalt)' }}>Manage all <ArrowRight size={14} className="inline" /></Link>} />
        {loading ? <RowSkeleton rows={3} /> : topListings.length === 0 ? (
          <div className="hub-empty"><Package size={22} /> <span>You have no active listings. <Link to="/sell" className="font-semibold">List your first item</Link>.</span></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="hub-table">
              <thead><tr><th>Item</th><th>Price</th><th>Views</th><th>Listed</th><th /></tr></thead>
              <tbody>
                {topListings.map(l => (
                  <tr key={l.id}>
                    <td><Link to={`/listings/${l.id}`} className="hub-item no-underline">
                      <span className="hub-thumb">{l.imageUrls?.[0] ? <img src={l.imageUrls[0]} alt="" /> : <ImageOff size={14} />}</span>
                      <span className="truncate">{l.title}</span>
                    </Link></td>
                    <td className="font-semibold">{formatRM(l.price)}</td>
                    <td><span className="inline-flex items-center gap-1"><Eye size={13} /> {l.views || 0}</span></td>
                    <td style={{ color: 'var(--brown-mid)' }}>{l.createdAt ? timeAgo(l.createdAt) : ''}</td>
                    <td className="text-right"><Link to={`/listings/${l.id}`} className="btn-ghost btn-sm no-underline">View</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* seller resources + shopping */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link to="/guides" className="product-card no-underline p-4 flex items-center gap-3"><span className="cat-icon"><BookOpen size={18} /></span><span><span className="block font-semibold">Seller guides</span><span className="block text-xs" style={{ color: 'var(--brown-mid)' }}>Photos, pricing and shipping tips</span></span></Link>
        <Link to="/safety" className="product-card no-underline p-4 flex items-center gap-3"><span className="cat-icon"><ShieldCheck size={18} /></span><span><span className="block font-semibold">Selling safely</span><span className="block text-xs" style={{ color: 'var(--brown-mid)' }}>Payments, shipping and disputes</span></span></Link>
        <Link to="/listings" className="product-card no-underline p-4 flex items-center gap-3"><span className="cat-icon"><ShoppingBag size={18} /></span><span><span className="block font-semibold">Shop the marketplace</span><span className="block text-xs" style={{ color: 'var(--brown-mid)' }}>Seller accounts can buy too</span></span></Link>
      </div>
    </div>
  );
}

function HubTitle({ icon: Icon, title, count, action }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-3">
      <h2 className="section-title flex items-center gap-2 m-0"><Icon size={18} style={{ color: 'var(--cobalt)' }} /> {title}
        {count != null && <span className="badge-neutral">{count}</span>}</h2>
      {action}
    </div>
  );
}
