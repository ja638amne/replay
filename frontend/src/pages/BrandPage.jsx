import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, Bell, Megaphone, Users } from 'lucide-react';
import { api } from '../lib/api';
import { formatRM, timeAgo } from '../lib/constants';
import ListingRow from '../components/listings/ListingRow';
import WTBForm from '../components/wtb/WTBForm';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { BrandBadge, ToyCard, SellerCard, SectionHead, brandPath, toyPath } from '../components/explore/ExploreCards';
import { EmptyState } from '../components/ui/Dashboard';

import { FloatingCrates } from '../components/illustrations/CrateArt';
import useParallax from '../lib/useParallax';

export default function BrandPage() {
  const { brand } = useParams();
  const px = useParallax();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [showWTB, setShowWTB] = useState(false);

  useEffect(() => {
    setData(null); setError('');
    api.get(`/api/explore/brands/${encodeURIComponent(brand)}`).then(setData).catch(err => setError(err.message));
  }, [brand]);

  if (error) return <div className="container-page py-20"><EmptyState title="Brand not found" text={error} action={<Link to="/explore" className="btn-primary no-underline">Back to Explore</Link>} /></div>;

  const s = data?.stats;
  return (
    <div>
      <section ref={px.ref} onMouseMove={px.onMouseMove} onMouseLeave={px.onMouseLeave} className="hero-band">
        <FloatingCrates />
        <div className="container-page pt-7 pb-10">
          <Link to="/explore" className="hero-crumb inline-flex items-center gap-1 text-sm no-underline hover:underline mb-4"><ChevronLeft size={16} /> Explore</Link>
          <div className="flex flex-col md:flex-row md:items-center gap-5">
            <BrandBadge brand={brand} size={76} onTint />
            <div className="flex-1 min-w-0">
              <p className="section-label">Brand</p>
              <h1 className="hero-band-title">{brand}</h1>
              {s && <p className="hero-band-sub">
                {s.listings} for sale · {s.spare} spare parts · {s.whole} whole toys{s.minPrice != null ? ` · ${formatRM(s.minPrice)} to ${formatRM(s.maxPrice)}` : ''}
              </p>}
            </div>
            <div className="flex gap-2 flex-wrap">
              <Link to={`/listings?brand=${encodeURIComponent(brand)}`} className="btn-primary no-underline">View all {brand}</Link>
              <button onClick={() => (user ? setShowWTB(true) : navigate('/login', { state: { from: brandPath(brand) } }))} className="btn-pill-light"><Bell size={16} /> Alert me</button>
            </div>
          </div>
          {data?.series?.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto mt-6 scrollbar-none">
              <span className="text-sm font-semibold pr-1 flex-shrink-0" style={{ color: 'rgba(255,255,255,.85)' }}>Series:</span>
              {data.series.map(se => (
                <Link key={se.name} to={`/listings?brand=${encodeURIComponent(brand)}&series=${encodeURIComponent(se.name)}`}
                  className="cat-chip no-underline whitespace-nowrap">
                  {se.name} <span style={{ opacity: .75 }}>{se.count}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="container-page py-4">
        <ListingRow title={`${brand} spare parts`} to={`/listings?brand=${encodeURIComponent(brand)}&type=spare_part`} items={data?.spareParts || []} loading={!data} emptyText={`No ${brand} spare parts for sale right now.`} />
        <ListingRow title={`${brand} whole toys`} to={`/listings?brand=${encodeURIComponent(brand)}&type=whole_toy`} items={data?.wholeToys || []} loading={!data} emptyText={`No complete ${brand} toys for sale right now.`} />

        {data?.toys?.length > 0 && (
          <section className="py-6 reveal">
            <SectionHead title={`${brand} parts finder`} subtitle="Pick a toy to see every part available and wanted" />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{data.toys.map(t => <ToyCard key={t.toy} toy={t} />)}</div>
          </section>
        )}

        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] py-6 reveal">
          {data?.sellers?.length > 0 && (
            <section>
              <SectionHead title={`Shops selling ${brand}`} to="/sellers" linkText="All shops" />
              <div className="grid gap-3 sm:grid-cols-2">{data.sellers.map(se => <SellerCard key={se.uid} seller={se} />)}</div>
            </section>
          )}
          <section>
            <SectionHead title={`Wanted ${brand} items`} to="/wanted" />
            {data?.wanted?.length ? (
              <div className="card p-0 overflow-hidden">
                {data.wanted.map((w, i) => (
                  <Link key={i} to={w.parentToy ? toyPath(brand, w.parentToy) : '/wanted'} className="flex items-center gap-3 px-4 py-3 border-b last:border-b-0 no-underline hover:bg-[rgba(61,46,36,0.03)]" style={{ borderColor: 'var(--line)' }}>
                    <span className="cat-icon w-8 h-8"><Megaphone size={15} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold truncate">{[w.partName, w.parentToy && (w.partName ? `for ${w.parentToy}` : w.parentToy)].filter(Boolean).join(' ') || `Any ${brand} ${w.listingType === 'spare_part' ? 'part' : 'toy'}`}</span>
                      <span className="block text-xs" style={{ color: 'var(--brown-mid)' }}>{[w.maxBudget && `up to ${formatRM(w.maxBudget)}`, timeAgo(w.createdAt)].filter(Boolean).join(' · ')}</span>
                    </span>
                  </Link>
                ))}
              </div>
            ) : <p className="text-sm" style={{ color: 'var(--brown-mid)' }}><Users size={14} className="inline mr-1" />No open requests for {brand} yet.</p>}
          </section>
        </div>
      </div>
      {showWTB && <WTBForm onClose={() => setShowWTB(false)} />}
    </div>
  );
}
