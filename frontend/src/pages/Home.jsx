import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Wrench, Package, Bell, Compass, ArrowRight, Users, Plus } from 'lucide-react';
import { api } from '../lib/api';
import { BRANDS } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { getRecentlyViewed } from '../lib/recentlyViewed';
import ListingRow from '../components/listings/ListingRow';
import WTBForm from '../components/wtb/WTBForm';
import { BrandBadge, brandPath } from '../components/explore/ExploreCards';
import { FloatingCrates } from '../components/illustrations/CrateArt';
import useParallax from '../lib/useParallax';

/**
 * Home is intentionally calm: one search, four shortcuts, then a few rows.
 * Deeper discovery (collections, shops, guides, parts finder) lives on Explore.
 */
export default function Home() {
  const { user, role } = useAuth();
  const px = useParallax();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [rows, setRows] = useState(null);
  const [wanted, setWanted] = useState([]);
  const [showWTB, setShowWTB] = useState(false);
  const [recent] = useState(() => getRecentlyViewed());

  useEffect(() => {
    let alive = true;
    Promise.all([api.get('/api/listings?limit=10'), api.get('/api/listings?type=spare_part&limit=10')])
      .then(([latest, spare]) => alive && setRows({ latest: latest.data || [], spare: spare.data || [] }))
      .catch(() => alive && setRows({ latest: [], spare: [] }));
    api.get('/api/stats/wanted').then(r => alive && setWanted((r.data || []).slice(0, 3))).catch(() => {});
    return () => { alive = false; };
  }, []);

  function search(e) {
    e.preventDefault();
    navigate(q.trim() ? `/listings?search=${encodeURIComponent(q.trim())}` : '/listings');
  }

  const SHORTCUTS = [
    { label: 'Spare parts', icon: Wrench, to: '/listings?type=spare_part' },
    { label: 'Whole toys', icon: Package, to: '/listings?type=whole_toy' },
    { label: 'Set an alert', icon: Bell, onClick: () => (user ? setShowWTB(true) : navigate('/login', { state: { from: '/home' } })) },
    // sellers get a quick way to list; everyone else gets Explore (also in the top bar)
    role === 'seller' ? { label: 'Sell a toy', icon: Plus, to: '/sell' } : { label: 'Explore', icon: Compass, to: '/explore' },
  ];

  return (
    <div>
      {/* Hero: one job — help people find a toy or part */}
      <section ref={px.ref} onMouseMove={px.onMouseMove} onMouseLeave={px.onMouseLeave} className="hero-band">
        <FloatingCrates />
        <div className="container-page pt-10 pb-12 md:pt-14 md:pb-16 text-center max-w-3xl">
          <p className="section-label">Marketplace</p>
          <h1 className="hero-band-title">Find the toy or <em>part</em> you're missing.</h1>
          <p className="hero-band-sub mb-7">Buy and sell whole toys and single spare parts from collectors.</p>
          <form onSubmit={search} role="search" className="hero-search max-w-xl mx-auto">
            <div className="relative flex-1 min-w-0">
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--brown-lt)' }} />
              <input type="search" size={1} aria-label="Search" value={q} onChange={e => setQ(e.target.value)}
                className="input pl-10 py-3 text-[15px] w-full" placeholder="e.g. Optimus Prime arm" />
            </div>
            <button type="submit" className="btn-primary btn-lg">Search</button>
          </form>

          <div className="grid grid-cols-4 gap-2 sm:gap-3 max-w-xl mx-auto mt-7">
            {SHORTCUTS.map(({ label, icon: Icon, to, onClick }) => {
              const inner = (<><span className="cat-icon"><Icon size={19} /></span><span className="block text-xs sm:text-sm font-semibold">{label}</span></>);
              return to
                ? <Link key={label} to={to} className="hero-shortcut no-underline">{inner}</Link>
                : <button key={label} onClick={onClick} className="hero-shortcut">{inner}</button>;
            })}
          </div>
        </div>
      </section>

      <div className="container-page pb-12">
        {recent.length > 0 && <ListingRow title="Recently viewed" items={recent.slice(0, 10)} />}

        <ListingRow title="Just listed" to="/listings" items={rows?.latest || []} loading={!rows}
          emptyText="No listings yet. New items will appear here as soon as sellers post them." />

        <section className="py-6 reveal">
          <div className="flex items-end justify-between mb-3">
            <h2 className="text-lg md:text-xl font-bold m-0">Brands</h2>
            <Link to="/explore" className="text-sm font-semibold no-underline hover:underline">All brands →</Link>
          </div>
          <div className="flex gap-4 overflow-x-auto scrollbar-none pb-1">
            {BRANDS.filter(b => b !== 'Other').map(b => (
              <Link key={b} to={brandPath(b)} className="no-underline flex flex-col items-center gap-2 w-20 flex-shrink-0">
                <BrandBadge brand={b} size={60} />
                <span className="text-xs font-medium text-center leading-tight">{b}</span>
              </Link>
            ))}
          </div>
        </section>

        <ListingRow title="Spare parts" to="/listings?type=spare_part" items={rows?.spare || []} loading={!rows} emptyText="No spare parts listed yet." />

        {wanted.length > 0 && (
          <section className="py-6 reveal">
            <div className="p-5 md:p-6 flex flex-col md:flex-row md:items-center gap-5" style={{ background: 'var(--butter-soft)', borderRadius: 'var(--radius-lg)' }}>
              <div className="md:w-64 flex-shrink-0">
                <h2 className="text-lg font-bold m-0 flex items-center gap-2"><Users size={18} /> Collectors are looking for</h2>
                <p className="text-sm m-0 mt-1" style={{ color: 'var(--brown-mid)' }}>Have one? List it and they are notified.</p>
              </div>
              <ul className="flex-1 grid gap-2 sm:grid-cols-3 list-none m-0 p-0">
                {wanted.map((w, i) => (
                  <li key={i} className="px-3 py-2.5 text-sm font-medium truncate" style={{ background: 'var(--surface)', borderRadius: 'var(--radius-md)' }}>
                    {[w.partName, w.parentToy && (w.partName ? `for ${w.parentToy}` : w.parentToy)].filter(Boolean).join(' ') || `Any ${w.brand || ''} item`}
                  </li>
                ))}
              </ul>
              <Link to="/wanted" className="btn-outline no-underline flex-shrink-0" style={{ background: 'var(--surface)' }}>See all <ArrowRight size={15} /></Link>
            </div>
          </section>
        )}
      </div>

      {showWTB && <WTBForm onClose={() => setShowWTB(false)} />}
    </div>
  );
}
