import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2, Package, ShieldCheck, TicketPercent, ShoppingBag } from 'lucide-react';
import { api } from '../lib/api';
import { formatRM } from '../lib/constants';
import { startCheckout } from '../lib/checkout';
import { useAppData } from '../context/AppDataContext';
import { EmptyState, RowSkeleton, PageHeader } from '../components/ui/Dashboard';
import Alert from '../components/ui/Alert';

export default function Cart() {
  const navigate = useNavigate();
  const { removeFromCart } = useAppData();
  const [items, setItems]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [quote, setQuote]     = useState(null);
  const [voucher, setVoucher] = useState('');
  const [error, setError]     = useState('');
  const [voucherError, setVoucherError] = useState('');
  const [paying, setPaying]   = useState(false);

  const available = items.filter(i => i.available);

  async function load() {
    setLoading(true);
    try { setItems((await api.get('/api/me/cart')).data || []); } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function refreshQuote(code = quote?.voucher?.code) {
    if (!available.length) { setQuote(null); return; }
    try {
      setQuote(await api.post('/api/checkout/quote', { listingIds: available.map(i => i.id), ...(code ? { voucherCode: code } : {}) }));
      setError('');
    } catch (err) {
      if (code) { setVoucherError(err.message); refreshQuote(null); } else setError(err.message);
    }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { refreshQuote(); }, [items]);

  async function remove(id) {
    await removeFromCart(id);
    setItems(list => list.filter(i => i.id !== id));
  }

  async function applyVoucher(e) {
    e.preventDefault();
    setVoucherError('');
    if (voucher.trim()) await refreshQuote(voucher.trim());
  }

  async function checkout() {
    setPaying(true); setError('');
    try { await startCheckout(available.map(i => i.id), quote?.voucher?.code, navigate); }
    catch (err) { setError(err.message); setPaying(false); }
  }

  const priceOf = (id) => quote?.items?.find(q => q.listingId === id);

  return (
    <div className="container-page py-8 md:py-10">
      <PageHeader eyebrow="Checkout" title="Your cart" subtitle={items.length ? `${items.length} item${items.length > 1 ? 's' : ''}` : undefined} />

      {loading ? <RowSkeleton /> : items.length === 0 ? (
        <EmptyState icon={ShoppingCart} title="Your cart is empty" text="Add toys or spare parts to buy several items in one payment."
          action={<Link to="/listings" className="btn-primary no-underline">Browse listings</Link>} />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_360px] items-start">
          <div className="space-y-3">
            {items.map(i => {
              const p = priceOf(i.id);
              return (
                <div key={i.id} className="card p-4 flex gap-4 items-center" style={{ opacity: i.available ? 1 : 0.6 }}>
                  <Link to={`/listings/${i.id}`} className="w-20 h-20 flex-shrink-0 overflow-hidden flex items-center justify-center" style={{ background: 'var(--milk)', borderRadius: 'var(--radius-md)', color: 'var(--brown-lt)' }}>
                    {i.imageUrls?.[0] ? <img src={i.imageUrls[0]} alt="" className="w-full h-full object-cover" /> : <Package size={24} />}
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link to={`/listings/${i.id}`} className="font-semibold no-underline hover:underline line-clamp-2">{i.title}</Link>
                    <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--brown-mid)' }}>{i.brand} · Sold by {i.sellerName}</p>
                    {!i.available && <p className="text-xs m-0 mt-1 font-semibold" style={{ color: 'var(--danger)' }}>{i.status === 'sold' ? 'Sold' : i.reserved ? 'Reserved by another buyer' : 'No longer available'}</p>}
                    {p?.offerId && <p className="text-xs m-0 mt-1" style={{ color: 'var(--success)' }}>Agreed offer price applied</p>}
                  </div>
                  <div className="text-right">
                    <p className="font-bold m-0">{formatRM(p ? p.price : i.price)}</p>
                    {p && p.price < Number(i.price) && <p className="text-xs line-through m-0" style={{ color: 'var(--brown-lt)' }}>{formatRM(i.price)}</p>}
                    <button onClick={() => remove(i.id)} className="btn-ghost btn-sm mt-1" aria-label={`Remove ${i.title}`}><Trash2 size={14} /> Remove</button>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="card lg:sticky lg:top-[calc(var(--header-h,64px)+16px)]">
            <h2 className="text-base font-semibold mt-0 mb-4">Order summary</h2>
            <form onSubmit={applyVoucher} className="mb-4">
              <label htmlFor="cart-voucher" className="label flex items-center gap-1.5"><TicketPercent size={15} /> Voucher code</label>
              {quote?.voucher ? (
                <div className="flex items-center justify-between p-2.5 text-sm" style={{ background: '#ECFDF3', borderRadius: 'var(--radius-md)', border: '1px solid #ABEFC6' }}>
                  <span className="font-semibold tracking-wider">{quote.voucher.code}</span>
                  <button type="button" onClick={() => { setVoucher(''); refreshQuote(null); }} className="underline font-semibold">Remove</button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input id="cart-voucher" className="input uppercase tracking-wider" maxLength={50} placeholder="Enter code (not case-sensitive)" value={voucher} onChange={e => setVoucher(e.target.value.toUpperCase())} />
                  <button type="submit" className="btn-outline">Apply</button>
                </div>
              )}
              {voucherError && <p className="text-xs mt-1.5 mb-0" style={{ color: 'var(--danger)' }}>{voucherError}</p>}
            </form>

            <dl className="text-sm space-y-2 m-0">
              <Row k={`Subtotal (${available.length} item${available.length !== 1 ? 's' : ''})`} v={formatRM(quote?.subtotal || 0)} />
              {quote?.discount > 0 && <Row k="Voucher discount" v={`− ${formatRM(quote.discount)}`} accent />}
              <Row k="Shipping" v="Arranged with seller" muted />
              <div className="border-t pt-3 mt-3" style={{ borderColor: 'var(--line)' }}><Row k="Total" v={formatRM(quote?.total || 0)} strong /></div>
            </dl>

            {error && <Alert type="error" className="mt-4">{error}</Alert>}
            <button onClick={checkout} disabled={paying || !available.length || !quote} className="btn-primary btn-lg w-full mt-5">
              <ShoppingBag size={17} /> {paying ? 'Opening checkout…' : `Checkout · ${formatRM(quote?.total || 0)}`}
            </button>
            <p className="text-xs mt-3 mb-0 flex items-center gap-1.5" style={{ color: 'var(--brown-mid)' }}>
              <ShieldCheck size={14} style={{ color: 'var(--success)' }} /> Items are reserved for you for 30 minutes during payment.
            </p>
            <p className="text-xs mt-1.5 mb-0" style={{ color: 'var(--brown-mid)' }}>Demo payment: no real money is charged.</p>
          </aside>
        </div>
      )}
    </div>
  );
}

function Row({ k, v, strong, muted, accent }) {
  return (
    <div className="flex justify-between gap-4">
      <dt style={{ color: 'var(--brown-mid)' }}>{k}</dt>
      <dd className={`m-0 ${strong ? 'text-lg font-bold' : 'font-medium'}`} style={{ color: accent ? 'var(--success)' : muted ? 'var(--brown-mid)' : undefined }}>{v}</dd>
    </div>
  );
}
