import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ShoppingBag, Search } from 'lucide-react';
import { api } from '../lib/api';
import { formatRM } from '../lib/constants';
import { useAppData } from '../context/AppDataContext';

/** Shown after a completed (demonstration) payment: ?checkout=<id>. Lists the items and the total paid. */
export default function CheckoutSuccess() {
  const [params] = useSearchParams();
  const { refresh } = useAppData();
  const checkoutId = params.get('checkout');
  const [info, setInfo] = useState(null);

  useEffect(() => {
    refresh();
    if (checkoutId) api.get(`/api/checkout/${encodeURIComponent(checkoutId)}`).then(r => { if (r.status === 'paid') setInfo(r); }).catch(() => {});
  }, [checkoutId, refresh]);

  return (
    <div className="container-page py-20 flex justify-center">
      <div className="card max-w-md w-full text-center py-10">
        <span className="mx-auto mb-5 flex items-center justify-center w-14 h-14"
          style={{ borderRadius: 999, background: '#ECFDF3', color: 'var(--success)' }}>
          <CheckCircle2 size={30} />
        </span>
        <h1 className="section-heading">Order confirmed</h1>
        <p className="text-sm mt-2 mb-6" style={{ color: 'var(--brown-mid)' }}>
          Your payment was successful. {info?.items?.length > 1 ? 'These items are' : 'The item is'} now marked as sold and the seller has been notified. You can track your order in your dashboard.
        </p>
        {info?.items && (
          <div className="text-left text-sm border-y py-3 mb-6 space-y-1" style={{ borderColor: 'var(--line)' }}>
            {info.items.map(i => <div key={i.listingId} className="flex justify-between gap-3"><span className="truncate">{i.title}</span><span>{formatRM(i.amount)}</span></div>)}
            <div className="flex justify-between font-bold pt-2"><span>Total paid</span><span>{formatRM(info.total)}</span></div>
          </div>
        )}
        <div className="flex gap-3 justify-center flex-wrap">
          <Link to="/dashboard?view=buying&tab=orders" className="btn-primary no-underline"><ShoppingBag size={16} /> View my orders</Link>
          <Link to="/listings" className="btn-outline no-underline"><Search size={16} /> Continue browsing</Link>
        </div>
      </div>
    </div>
  );
}
