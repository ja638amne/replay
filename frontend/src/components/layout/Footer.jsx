import { Link } from 'react-router-dom';
import { ShieldCheck, Recycle } from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../../context/AuthContext';

const COLUMNS = [
  { title: 'Shop', links: [['Explore', '/explore'], ['All listings', '/listings'], ['Spare parts', '/listings?type=spare_part'], ['Whole toys', '/listings?type=whole_toy'], ['Shops', '/sellers'], ['Wanted board', '/wanted']] },
  { title: 'Sell', links: [['Start selling', '/sell'], ['Seller dashboard', '/dashboard'], ['What buyers want', '/wanted'], ['Selling safely', '/safety']] },
  { title: 'Help', links: [['Help centre', '/help'], ['Safety tips', '/safety'], ['Collector guides', '/guides'], ['How Re:Play works', '/about']] },
  { title: 'Company', links: [['About us', '/about'], ['Terms of use', '/terms'], ['Privacy policy', '/privacy']] },
];

/** Site footer: deep navy "theatre" band with the gold-bulb rail along the top. */
export default function Footer() {
  const { user, isAdmin } = useAuth();
  return (
    <footer className="site-footer mt-auto">
      <div className="footer-rail" aria-hidden>{Array.from({ length: 30 }).map((_, i) => <i key={i} />)}</div>
      <div className="container-page py-12 grid gap-10 md:grid-cols-[1.3fr_repeat(4,1fr)]">
        <div className="max-w-xs">
          {/* same target as the header logo */}
          <Logo to={isAdmin ? '/admin' : user ? '/home' : '/'} />
          <p className="footer-tagline mt-4">The marketplace for rare toys and the spare parts that <em>complete</em> them.</p>
          <div className="flex flex-col gap-2 mt-4 text-xs footer-muted">
            <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} className="footer-ok" /> Secure checkout</span>
            <span className="inline-flex items-center gap-1.5"><Recycle size={14} className="footer-ok" /> Supporting SDG 12</span>
          </div>
        </div>
        {COLUMNS.map(col => (
          <div key={col.title}>
            <h3 className="footer-heading">{col.title}</h3>
            <ul className="space-y-2 list-none p-0 m-0">
              {col.links.map(([label, to]) => (
                <li key={label}><Link to={to} className="footer-link no-underline">{label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="footer-bottom">
        <div className="container-page py-5 flex flex-col sm:flex-row gap-2 justify-between text-xs">
          <span>© {new Date().getFullYear()} Re:Play. All rights reserved.</span>
          <span>Prices in Malaysian Ringgit (MYR)</span>
        </div>
      </div>
    </footer>
  );
}
