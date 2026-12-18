import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Tag, Sparkles, Handshake, PackageOpen, CalendarClock, Package } from 'lucide-react';
import { api } from '../lib/api';
import { formatRM } from '../lib/constants';
import { GUIDES } from '../lib/guides';
import { getRecentlyViewed, clearRecentlyViewed } from '../lib/recentlyViewed';
import ListingCard from '../components/listings/ListingCard';
import { BrandBadge, ToyCard, SellerCard, GuideCard, SectionHead, brandPath } from '../components/explore/ExploreCards';
import { PageHeader } from '../components/ui/Dashboard';

export default function Explore() {
  const [data, setData] = useState(null);
  const [recent, setRecent] = useState(getRecentlyViewed());
  useEffect(() => { api.get('/api/explore').then(setData).catch(() => setData({ brands: [], toys: [], sellers: [], collections: {}, totals: {} })); }, []);

  const c = data?.collections || {};
  const COLLECTIONS = [
    { title: 'Under RM 20', desc: 'Small parts, small prices', to: '/listings?maxPrice=20', count: c.under20, icon: Tag, tint: '#FFF3C7' },
    { title: 'New this week', desc: 'Fresh listings', to: '/listings?sort=newest', count: c.newThisWeek, icon: CalendarClock, tint: '#E6EEFC' },
    { title: 'Rare finds', desc: 'Limited and discontinued', to: '/listings?type=whole_toy&subtype=limited_edition', count: c.rare, icon: Sparkles, tint: '#F1E6FA' },
    { title: 'Make an offer', desc: 'Sellers open to offers', to: '/listings?negotiable=1', count: c.acceptsOffers, icon: Handshake, tint: '#E3F4EA' },
    { title: 'Brand new', desc: 'Sealed and unused', to: '/listings?condition=brand_new', count: c.brandNew, icon: PackageOpen, tint: '#FDEBE3' },
  ];

  return (
    <div className="container-page py-6 md:py-8">
      <PageHeader eyebrow="Explore" title={<>Discover something to <em>complete</em> your collection</>}
        action={data?.totals && (
          <dl className="flex flex-wrap gap-2 m-0">
            {[['listings', 'for sale'], ['sellers', 'shops'], ['wanted', 'requests'], ['sold', 'sold']].map(([k, l]) => (
              <div key={k} className="hero-stat"><dd className="m-0"><b>{data.totals[k] ?? 0}</b></dd><dt><span>{l}</span></dt></div>
            ))}
          </dl>
        )} />

      {/* Curated collections */}
      <section className="mb-10 reveal">
        <SectionHead title="Collections" />
        <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {COLLECTIONS.map(({ title, desc, to, count, icon: Icon, tint }) => (
            <Link key={title} to={to} className="no-underline p-4 border hover:shadow-piecen-md transition-shadow flex flex-col gap-3" style={{ background: tint, borderColor: 'transparent', borderRadius: 'var(--radius-lg)' }}>
              <span className="w-10 h-10 flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.75)', borderRadius: 'var(--radius-md)' }}><Icon size={19} /></span>
              <span>
                <span className="block font-bold">{title}</span>
                <span className="block text-xs" style={{ color: 'var(--brown-mid)' }}>{desc}{count != null ? ` · ${count} item${count !== 1 ? 's' : ''}` : ''}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Brands */}
      <section className="mb-10 reveal">
        <SectionHead title="Brands" />
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
          {(data?.brands || []).map(b => (
            <Link key={b.brand} to={brandPath(b.brand)} className="product-card no-underline p-4 flex items-center gap-3">
              <BrandBadge brand={b.brand} size={44} />
              <span className="min-w-0">
                <span className="block font-semibold truncate">{b.brand}</span>
                <span className="block text-xs" style={{ color: 'var(--brown-mid)' }}>{b.count} listing{b.count !== 1 ? 's' : ''}{b.minPrice != null ? ` · from ${formatRM(b.minPrice)}` : ''}</span>
              </span>
            </Link>
          ))}
          {data && data.brands.length === 0 && <p className="text-sm col-span-full" style={{ color: 'var(--brown-mid)' }}>No brands yet.</p>}
        </div>
      </section>

      {/* Toys / parts finder */}
      {data?.toys?.length > 0 && (
        <section className="mb-10 reveal">
          <SectionHead title="Parts finder" subtitle="See every part of a toy in one place" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.toys.slice(0, 4).map(t => <ToyCard key={`${t.brand}-${t.toy}`} toy={t} />)}
          </div>
        </section>
      )}

      {/* Shops */}
      {data?.sellers?.length > 0 && (
        <section className="mb-10 reveal">
          <SectionHead title="Top shops" subtitle="Highly rated collectors selling on Re:Play" to="/sellers" linkText="All shops" />
          <div className="grid gap-3 sm:grid-cols-3">
            {data.sellers.slice(0, 3).map(s => <SellerCard key={s.uid} seller={s} />)}
          </div>
        </section>
      )}

      {/* Guides */}
      <section className="mb-10 reveal">
        <SectionHead title="Collector guides" subtitle="Tips for buying, selling and caring for toys" to="/guides" />
        <div className="grid gap-3 sm:grid-cols-3">
          {GUIDES.slice(0, 3).map(g => <GuideCard key={g.slug} guide={g} />)}
        </div>
      </section>

      {/* Recently viewed */}
      {recent.length > 0 && (
        <section className="reveal">
          <div className="flex items-end justify-between mb-3">
            <h2 className="text-lg md:text-xl font-bold m-0">Recently viewed</h2>
            <button onClick={() => { clearRecentlyViewed(); setRecent([]); }} className="text-sm font-semibold underline" style={{ color: 'var(--brown-mid)' }}>Clear</button>
          </div>
          <div className="grid gap-3 grid-cols-2 md:grid-cols-4 lg:grid-cols-6">
            {recent.slice(0, 6).map(l => <ListingCard key={l.id} listing={l} />)}
          </div>
        </section>
      )}
      {!data && <div className="grid gap-3 grid-cols-2 lg:grid-cols-5">{Array.from({ length: 10 }).map((_, i) => <div key={i} className="skeleton h-28" />)}</div>}
      {data && data.brands.length === 0 && <div className="card text-center py-10"><Package className="mx-auto mb-2" /><p className="m-0">Listings will appear here once sellers start posting.</p></div>}
    </div>
  );
}
