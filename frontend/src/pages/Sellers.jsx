import { useEffect, useState } from 'react';
import { Store } from 'lucide-react';
import { api } from '../lib/api';
import { SellerCard } from '../components/explore/ExploreCards';
import { PageHeader, EmptyState } from '../components/ui/Dashboard';

const SORTS = [['rating', 'Top rated'], ['listings', 'Most listings'], ['sales', 'Most sales']];

export default function Sellers() {
  const [sort, setSort] = useState('rating');
  const [q, setQ] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => { setData(null); api.get(`/api/explore/sellers?sort=${sort}`).then(r => setData(r.data || [])).catch(() => setData([])); }, [sort]);

  const term = q.trim().toLowerCase();
  const shown = (data || []).filter(s => !term || [s.displayName, s.username, s.location, ...(s.brands || [])].some(v => v?.toLowerCase().includes(term)));

  return (
    <div className="container-page py-8">
      <PageHeader eyebrow="Shops" title="Browse shops" subtitle="Collectors and resellers selling on Re:Play"
        action={<div className="flex gap-2 flex-wrap">
          <input type="search" className="input py-2 w-56" placeholder="Search shops, places, brands" value={q} onChange={e => setQ(e.target.value)} aria-label="Search shops" />
          <div className="segmented" role="group" aria-label="Sort shops">{SORTS.map(([v, l]) => <button key={v} aria-pressed={sort === v} onClick={() => setSort(v)}>{l}</button>)}</div>
        </div>} />
      {data === null
        ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-44" />)}</div>
        : shown.length === 0
          ? <EmptyState icon={Store} title="No shops found" text="Try a different search." />
          : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{shown.map(s => <SellerCard key={s.uid} seller={s} />)}</div>}
    </div>
  );
}
