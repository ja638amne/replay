import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ChevronLeft, Package, Wrench, BadgeCheck, MapPin, Eye, Handshake, TicketPercent, ShieldCheck,
  ShoppingBag, Store, Heart, ShoppingCart, MessageSquare, Flag, TrendingUp, Clock,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useAppData } from '../context/AppDataContext';
import { CONDITION_LABEL, SUBTYPE_LABEL, formatRM } from '../lib/constants';
import { startCheckout } from '../lib/checkout';
import Alert from '../components/ui/Alert';
import { Stars } from '../components/ui/Stars';
import { PageSpinner } from '../components/ui/Spinner';
import ListingCard from '../components/listings/ListingCard';
import ContactSellerModal from '../components/listings/ContactSellerModal';
import ReportModal from '../components/listings/ReportModal';
import { addRecentlyViewed } from '../lib/recentlyViewed';

const SUBTYPE_CLS = { limited_edition: 'badge-limited', discontinued: 'badge-discontinued', in_production: 'badge-neutral' };

export default function ListingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { wishlistIds, toggleWishlist, cartIds, addToCart } = useAppData();

  const [listing, setListing]   = useState(null);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading]   = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeImg, setActiveImg] = useState(0);

  const [quote, setQuote]       = useState(null); // includes accepted-offer price + voucher
  const [offer, setOffer]       = useState('');
  const [offerMsg, setOfferMsg] = useState(null);
  const [sendingOffer, setSendingOffer] = useState(false);
  const [voucher, setVoucher]   = useState('');
  const [voucherMsg, setVoucherMsg] = useState(null);
  const [buying, setBuying]     = useState(false);
  const [buyError, setBuyError] = useState('');
  const [modal, setModal]       = useState(null); // 'contact' | 'report'

  useEffect(() => {
    setLoading(true); setNotFound(false); setActiveImg(0); setQuote(null); setVoucher(''); setVoucherMsg(null);
    api.get(`/api/listings/${id}`)
      .then(res => { setListing(res.data); addRecentlyViewed(res.data); })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
    api.get(`/api/listings/${id}/insights`).then(setInsights).catch(() => setInsights(null));
  }, [id]);

  const isSeller = user?.uid === listing?.sellerId;
  const canBuy = listing && user && !isSeller && !isAdmin && listing.status === 'active';

  // Price quote (accepted offer price) for logged-in buyers.
  useEffect(() => {
    if (!canBuy) return;
    api.post('/api/checkout/quote', { listingIds: [id] }).then(setQuote).catch(() => setQuote(null));
  }, [canBuy, id]);

  async function handleOffer(e) {
    e.preventDefault();
    if (!user) return navigate('/login', { state: { from: `/listings/${id}` } });
    setSendingOffer(true); setOfferMsg(null);
    try {
      await api.post('/api/offers', { listingId: id, offerAmount: Number(offer) });
      setOfferMsg({ type: 'success', text: 'Offer sent. You will be notified when the seller responds.' });
      setOffer('');
    } catch (err) {
      setOfferMsg({ type: 'error', text: err.message });
    } finally { setSendingOffer(false); }
  }

  async function handleVoucher(e) {
    e.preventDefault();
    const code = voucher.trim();
    if (!code) return;
    if (!user) return navigate('/login', { state: { from: `/listings/${id}` } });
    setVoucherMsg(null);
    try {
      const q = await api.post('/api/checkout/quote', { listingIds: [id], voucherCode: code });
      setQuote(q);
      setVoucherMsg({ type: 'success', text: `Voucher applied. You save ${formatRM(q.discount)}.` });
    } catch (err) {
      setVoucherMsg({ type: 'error', text: err.message });
    }
  }

  async function removeVoucher() {
    setVoucher(''); setVoucherMsg(null);
    api.post('/api/checkout/quote', { listingIds: [id] }).then(setQuote).catch(() => {});
  }

  async function handleBuy() {
    if (!user) return navigate('/login', { state: { from: `/listings/${id}` } });
    setBuying(true); setBuyError('');
    try {
      await startCheckout([id], quote?.voucher?.code, navigate);
    } catch (err) {
      setBuyError(err.message);
      setBuying(false);
    }
  }

  function requireLogin(fn) {
    return () => { if (!user) navigate('/login', { state: { from: `/listings/${id}` } }); else fn(); };
  }

  if (loading) return <PageSpinner />;

  if (notFound || !listing) return (
    <div className="container-page py-24 text-center">
      <span className="cat-icon mx-auto mb-4 w-12 h-12"><Package size={22} /></span>
      <h1 className="section-heading">Listing not available</h1>
      <p className="section-sub mx-auto">This listing may have been sold or removed by the seller.</p>
      <Link to="/listings" className="btn-primary no-underline mt-6">Browse listings</Link>
    </div>
  );

  const isSpare    = listing.listingType === 'spare_part';
  const imgUrls    = listing.imageUrls || [];
  const badge      = isSpare ? { cls: 'badge-spare', label: 'Spare part' } : listing.toySubtype ? { cls: SUBTYPE_CLS[listing.toySubtype], label: SUBTYPE_LABEL[listing.toySubtype] } : null;
  const Placeholder = isSpare ? Wrench : Package;
  const isActive   = listing.status === 'active';
  const reservedByOther = listing.reserved && !quote; // quote fails when reserved by someone else
  const item       = quote?.items?.[0];
  const basePrice  = item ? item.price : Number(listing.price);
  const finalPrice = quote ? quote.total : Number(listing.price);
  const hasOfferPrice = item && item.offerId;
  const saved      = wishlistIds.includes(listing.id);
  const inCart     = cartIds.includes(listing.id);

  const specs = [
    ['Type', isSpare ? 'Spare part' : 'Whole toy'],
    ['Brand', <Link key="b" to={`/brands/${encodeURIComponent(listing.brand)}`} className="underline">{listing.brand}</Link>],
    listing.series && ['Series', <Link key="s" to={`/listings?brand=${encodeURIComponent(listing.brand)}&series=${encodeURIComponent(listing.series)}`} className="underline">{listing.series}</Link>],
    ['Condition', CONDITION_LABEL[listing.condition] || listing.condition],
    isSpare && listing.parentToy && ['Compatible with', <Link key="t" to={`/toys/${encodeURIComponent(listing.brand)}/${encodeURIComponent(listing.parentToy)}`} className="underline">{listing.parentToy}</Link>],
    isSpare && listing.partName  && ['Part', listing.partName],
    !isSpare && listing.toySubtype && ['Category', SUBTYPE_LABEL[listing.toySubtype]],
    listing.location && ['Location', listing.location],
  ].filter(Boolean);

  return (
    <div className="container-page py-6 md:py-10">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm mb-6" style={{ color: 'var(--brown-mid)' }}>
        <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1 hover:underline"><ChevronLeft size={16} /> Back</button>
        <span aria-hidden="true">/</span>
        <Link to={`/listings?type=${listing.listingType}`} className="no-underline hover:underline">{isSpare ? 'Spare parts' : 'Whole toys'}</Link>
        <span aria-hidden="true">/</span>
        <span className="truncate" style={{ color: 'var(--brown)' }}>{listing.title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] items-start">
        {/* Gallery + description */}
        <div>
          <div className="relative aspect-square md:aspect-[4/3] overflow-hidden border" style={{ background: 'var(--milk)', borderColor: 'var(--line)', borderRadius: 'var(--radius-lg)' }}>
            {imgUrls[activeImg]
              ? <img src={imgUrls[activeImg]} alt={listing.title} className="w-full h-full object-contain" />
              : <div className="w-full h-full flex flex-col items-center justify-center gap-2" style={{ color: 'var(--brown-lt)' }}><Placeholder size={56} strokeWidth={1.25} /><span className="text-sm">No photo provided</span></div>}
          </div>
          {imgUrls.length > 1 && (
            <div className="flex gap-2 mt-3">
              {imgUrls.map((url, i) => (
                <button key={url} onClick={() => setActiveImg(i)} aria-label={`Show image ${i + 1}`} aria-pressed={i === activeImg}
                  className="w-20 h-20 overflow-hidden border-2 transition-colors" style={{ borderRadius: 'var(--radius-md)', borderColor: i === activeImg ? 'var(--brown)' : 'var(--line)' }}>
                  <img src={url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <section className="card mt-6">
            <h2 className="text-base font-semibold mb-2">Description</h2>
            <p className="text-sm whitespace-pre-line m-0" style={{ color: 'var(--brown-mid)' }}>{listing.description}</p>
          </section>

          <section className="card mt-4">
            <h2 className="text-base font-semibold mb-3">Item details</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2.5 text-sm m-0">
              {specs.map(([k, v]) => (
                <div key={k} className="contents"><dt style={{ color: 'var(--brown-mid)' }}>{k}</dt><dd className="m-0 font-medium">{v}</dd></div>
              ))}
            </dl>
          </section>
        </div>

        {/* Purchase panel */}
        <aside className="lg:sticky lg:top-[calc(var(--header-h,64px)+16px)] space-y-4">
          <div className="card">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap gap-2 mb-3">
                {badge && <span className={badge.cls}>{badge.label}</span>}
                {listing.isNegotiable && <span className="badge-success">Negotiable</span>}
                {!isActive && <span className="badge-danger">{listing.status === 'sold' ? 'Sold' : 'Unavailable'}</span>}
                {isActive && listing.reserved && <span className="badge-warning">Reserved</span>}
              </div>
              {!isSeller && !isAdmin && (
                <button onClick={requireLogin(() => toggleWishlist(listing.id))} className="btn-ghost px-2 -mt-1 -mr-2" aria-pressed={saved}
                  aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'} title={saved ? 'Saved' : 'Save'} style={{ color: saved ? '#C0392B' : undefined }}>
                  <Heart size={20} style={{ fill: saved ? '#C0392B' : 'transparent' }} />
                </button>
              )}
            </div>

            <h1 className="m-0" style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, fontSize: 'clamp(1.9rem, 2.8vw, 2.4rem)', lineHeight: 1.05 }}>{listing.title}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm mt-2" style={{ color: 'var(--brown-mid)' }}>
              {listing.location && <span className="inline-flex items-center gap-1"><MapPin size={14} />{listing.location}</span>}
              {typeof listing.views === 'number' && <span className="inline-flex items-center gap-1"><Eye size={14} />{listing.views} views</span>}
            </div>

            <div className="mt-5">
              <div className="flex items-baseline gap-3">
                <span style={{ fontFamily: "'Anton', sans-serif", fontSize: 34, letterSpacing: '.02em', lineHeight: 1.1, color: 'var(--cobalt)' }}>{formatRM(finalPrice)}</span>
                {finalPrice < Number(listing.price) && <span className="text-base line-through" style={{ color: 'var(--brown-lt)' }}>{formatRM(listing.price)}</span>}
              </div>
              {hasOfferPrice && <p className="text-sm mt-1 mb-0" style={{ color: 'var(--success)' }}>Your agreed offer price of {formatRM(basePrice)} is applied.</p>}
            </div>

            {isSeller ? (
              <div className="mt-5">
                <Alert type="info">This is your listing. Manage it from your seller dashboard.</Alert>
                <Link to="/dashboard" className="btn-outline no-underline w-full mt-3">Go to dashboard</Link>
              </div>
            ) : isAdmin ? (
              <Alert type="info" className="mt-5">Administrators cannot buy items.</Alert>
            ) : isActive && reservedByOther && user ? (
              <Alert type="info" className="mt-5"><span className="inline-flex items-center gap-1.5"><Clock size={14} /> Another buyer is checking out this item. It will become available again if they do not complete payment within 30 minutes.</span></Alert>
            ) : isActive ? (
              <>
                <div className="grid grid-cols-[1fr_auto] gap-2 mt-5">
                  <button onClick={handleBuy} disabled={buying} className="btn-primary btn-lg">
                    <ShoppingBag size={18} /> {buying ? 'Opening checkout…' : 'Buy now'}
                  </button>
                  <button onClick={requireLogin(() => (inCart ? navigate('/cart') : addToCart(listing.id)))} className="btn-outline btn-lg" title={inCart ? 'View cart' : 'Add to cart'}>
                    <ShoppingCart size={18} /> <span className="hidden sm:inline">{inCart ? 'In cart' : 'Add to cart'}</span>
                  </button>
                </div>
                {buyError && <Alert type="error" className="mt-3">{buyError}</Alert>}
                {!user && <p className="text-xs text-center mt-2 mb-0" style={{ color: 'var(--brown-mid)' }}>You will be asked to log in first.</p>}
              </>
            ) : (
              <Alert type="info" className="mt-5">This item is no longer available.</Alert>
            )}

            {!isSeller && !isAdmin && (
              <button onClick={requireLogin(() => setModal('contact'))} className="btn-outline w-full mt-2"><MessageSquare size={16} /> Chat with seller</button>
            )}

            <div className="flex items-center gap-2 text-xs mt-4 pt-4 border-t" style={{ borderColor: 'var(--line)', color: 'var(--brown-mid)' }}>
              <ShieldCheck size={15} style={{ color: 'var(--success)' }} /> Secure checkout. Demo payment: no real money is charged.
            </div>
          </div>

          {/* Price guide */}
          {insights?.priceGuide && (
            <div className="card">
              <h2 className="text-base font-semibold flex items-center gap-2 mb-1"><TrendingUp size={18} /> Price guide</h2>
              <p className="text-sm m-0" style={{ color: 'var(--brown-mid)' }}>
                {insights.priceGuide.basis === 'sold' ? 'Similar items sold' : 'Similar items are listed'} for{' '}
                <strong style={{ color: 'var(--brown)' }}>{formatRM(insights.priceGuide.min)} to {formatRM(insights.priceGuide.max)}</strong>
                {' '}(median {formatRM(insights.priceGuide.median)}, {insights.priceGuide.count} items).
              </p>
              <PriceBar guide={insights.priceGuide} price={Number(listing.price)} />
            </div>
          )}

          {/* Offer */}
          {!isSeller && !isAdmin && isActive && listing.isNegotiable && !hasOfferPrice && !reservedByOther && (
            <form onSubmit={handleOffer} className="card">
              <h2 className="text-base font-semibold flex items-center gap-2 mb-1"><Handshake size={18} /> Make an offer</h2>
              <p className="text-sm mb-3" style={{ color: 'var(--brown-mid)' }}>The seller can accept, reject or send a counter-offer.</p>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm" style={{ color: 'var(--brown-mid)' }}>RM</span>
                  <input type="number" min="0.01" step="0.01" required inputMode="decimal" aria-label="Offer amount in RM"
                    value={offer} onChange={e => setOffer(e.target.value)} className="input pl-11" placeholder="0.00" />
                </div>
                <button type="submit" disabled={sendingOffer} className="btn-outline">{sendingOffer ? 'Sending…' : 'Send offer'}</button>
              </div>
              {offerMsg && <Alert type={offerMsg.type} className="mt-3">{offerMsg.text}</Alert>}
            </form>
          )}

          {/* Voucher */}
          {canBuy && !reservedByOther && (
            <form onSubmit={handleVoucher} className="card">
              <h2 className="text-base font-semibold flex items-center gap-2 mb-3"><TicketPercent size={18} /> Voucher code</h2>
              {quote?.voucher ? (
                <div className="flex items-center justify-between gap-3 p-3" style={{ background: '#ECFDF3', borderRadius: 'var(--radius-md)', border: '1px solid #ABEFC6' }}>
                  <div className="text-sm"><span className="font-semibold tracking-wider">{quote.voucher.code}</span><span style={{ color: 'var(--brown-mid)' }}> · saves {formatRM(quote.discount)}</span></div>
                  <button type="button" onClick={removeVoucher} className="text-sm font-semibold underline">Remove</button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input type="text" aria-label="Voucher code" placeholder="Enter code (not case-sensitive)" value={voucher} maxLength={50}
                    onChange={e => setVoucher(e.target.value.toUpperCase())} className="input flex-1 uppercase tracking-wider" />
                  <button type="submit" className="btn-outline">Apply</button>
                </div>
              )}
              {voucherMsg?.type === 'error' && <Alert type="error" className="mt-3">{voucherMsg.text}</Alert>}
            </form>
          )}

          {/* Seller */}
          <div className="card">
            <div className="flex items-center gap-3">
              <span className="cat-icon"><Store size={20} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-xs m-0" style={{ color: 'var(--brown-mid)' }}>Sold by</p>
                <p className="font-semibold m-0 flex items-center gap-1 truncate">
                  {listing.sellerName || listing.sellerUsername || 'Seller'}
                  {listing.sellerVerified && <BadgeCheck size={16} style={{ color: 'var(--success)' }} aria-label="Verified seller" />}
                </p>
                <Stars value={listing.sellerRating} count={listing.sellerRatingCount} />
              </div>
              {listing.sellerUsername && <Link to={`/sellers/${listing.sellerUsername}`} className="btn-outline btn-sm no-underline">View shop</Link>}
            </div>
            {!isSeller && user && (
              <button onClick={() => setModal('report')} className="text-xs inline-flex items-center gap-1 mt-4 hover:underline" style={{ color: 'var(--brown-mid)' }}>
                <Flag size={12} /> Report this listing
              </button>
            )}
          </div>
        </aside>
      </div>

      {insights?.otherParts?.length > 0 && (
        <Related title={isSpare ? `More parts for ${listing.parentToy || 'this toy'}` : 'Spare parts for this toy'} items={insights.otherParts} />
      )}
      {insights?.similar?.length > 0 && <Related title={`More ${listing.brand} ${isSpare ? 'parts' : 'toys'}`} items={insights.similar} />}

      {modal === 'contact' && <ContactSellerModal listing={listing} onClose={() => setModal(null)} />}
      {modal === 'report' && <ReportModal listing={listing} onClose={() => setModal(null)} />}
    </div>
  );
}

function Related({ title, items }) {
  return (
    <section className="mt-12">
      <h2 className="text-lg font-semibold mb-4">{title}</h2>
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {items.map(l => <ListingCard key={l.id} listing={l} />)}
      </div>
    </section>
  );
}

/** Horizontal range bar showing where this listing's price sits in the price guide. */
function PriceBar({ guide, price }) {
  const span = Math.max(guide.max - guide.min, 0.01);
  const pos = Math.min(100, Math.max(0, ((price - guide.min) / span) * 100));
  const verdict = price <= guide.median ? 'at or below the median' : 'above the median';
  return (
    <div className="mt-4">
      <div className="relative h-2" style={{ background: 'var(--butter-soft)', borderRadius: 999 }}>
        <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 border-2" style={{ left: `${pos}%`, background: 'var(--brown)', borderColor: 'var(--surface)', borderRadius: 999 }} aria-hidden="true" />
      </div>
      <div className="flex justify-between text-xs mt-1.5" style={{ color: 'var(--brown-mid)' }}>
        <span>{formatRM(guide.min)}</span><span>{formatRM(guide.max)}</span>
      </div>
      <p className="text-xs mt-2 mb-0" style={{ color: 'var(--brown-mid)' }}>This listing is priced {verdict}.</p>
    </div>
  );
}
