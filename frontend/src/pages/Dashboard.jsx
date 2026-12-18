import { Navigate, Link, useSearchParams } from 'react-router-dom';
import { Store, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PageSpinner } from '../components/ui/Spinner';
import BuyerDashboard  from './BuyerDashboard';
import SellerDashboard from './SellerDashboard';

/**
 * Buyers see the buyer dashboard. Sellers can also buy (the API allows any account to buy, except its own
 * listings), so sellers get a Selling / Buying switch: ?view=buying shows the buyer dashboard
 * (offers they made, purchases, saved items, Want-to-Buy alerts).
 */
export default function Dashboard() {
  const { user, isAdmin, role, loading } = useAuth();
  const [params] = useSearchParams();

  if (loading)  return <PageSpinner />;
  if (!user)    return <Navigate to="/login" replace state={{ from: '/dashboard' }} />;
  if (isAdmin)  return <Navigate to="/admin" replace />;
  if (role !== 'seller') return <BuyerDashboard />;

  const buying = params.get('view') === 'buying';
  return (
    <>
      <div className="container-page pt-6 md:pt-8 -mb-2 md:-mb-4">
        <nav className="segmented" aria-label="Dashboard view">
          <Link to="/dashboard" aria-current={!buying ? 'page' : undefined} className="no-underline inline-flex items-center gap-1.5"><Store size={15} /> Selling</Link>
          <Link to="/dashboard?view=buying" aria-current={buying ? 'page' : undefined} className="no-underline inline-flex items-center gap-1.5"><ShoppingBag size={15} /> Buying</Link>
        </nav>
      </div>
      {buying ? <BuyerDashboard /> : <SellerDashboard />}
    </>
  );
}
