import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bell, X, ChevronLeft, ChevronRight, SlidersHorizontal, SearchX } from 'lucide-react';
import { api } from '../lib/api';
import ListingCard from '../components/listings/ListingCard';
import WTBForm from '../components/wtb/WTBForm';
import Modal from '../components/ui/Modal';
import { GlossyTile } from '../components/illustrations/Glossy';
import CategoryBanner from '../components/listings/CategoryBanner';
import { BRANDS, CONDITIONS, LISTING_TYPES, TOY_SUBTYPES, formatRM } from '../lib/constants';

const PAGE_SIZE = 24;
const SORTS = [
  { val: 'newest',     label: 'Newest first' },
  { val: 'popular',    label: 'Most popular' },
  { val: 'price_asc',  label: 'Price: low to high' },
  { val: 'price_desc', label: 'Price: high to low' },
];
const FILTER_KEYS = ['type', 'subtype', 'brand', 'series', 'minPrice', 'maxPrice', 'condition', 'negotiable', 'search'];

export default function Listings() {
  const [params, setParams]     = useSearchParams();
  const [listings, setListings] = useState([]);
  const [total, setTotal]       = useState(0);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [showWTB, setShowWTB]   = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [seriesOptions, setSeriesOptions] = useState([]);
  const [searchLogId, setSearchLogId] = useState(null);

  const get = (k) => params.get(k) || '';
  const search = get('search');
  const sort   = get('sort') || (search ? 'relevance' : 'newest');
  const page   = Math.max(1, Number(get('page') || 1));
  const conditions = get('condition') ? get('condition').split(',') : [];

  function setFilters(changes) {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => { if (v) next.set(k, v); else next.delete(k); });
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  }

  useEffect(() => {
    setLoading(true); setError('');
    const q = new URLSearchParams();
    FILTER_KEYS.forEach(k => { const v = params.get(k); if (v) q.set(k, v); });
    q.set('sort', sort); q.set('page', String(page)); q.set('limit', String(PAGE_SIZE));
    api.get(`/api/listings?${q}`)
      .then(r => {
        setListings(r.data || []); setTotal(r.total || 0);
        setSeriesOptions(r.facets?.series || []);
        if (page === 1) setSearchLogId(r.searchLogId || null);
      })
      .catch(() => { setListings([]); setTotal(0); setError('Listings could not be loaded. Please try again.'); })
      .finally(() => setLoading(false));
    window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  function onOpen(listing) {
    if (!searchLogId) return;
    const position = (page - 1) * PAGE_SIZE + listings.findIndex(l => l.id === listing.id);
    api.post('/api/stats/search-click', { searchLogId, listingId: listing.id, position }).catch(() => {});
  }

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const chips = [
    search && ['search', `“${search}”`],
    get('type') && ['type', LISTING_TYPES.find(t => t.val === get('type'))?.label],
    get('subtype') && ['subtype', TOY_SUBTYPES.find(s => s.val === get('subtype'))?.label],
    get('brand') && ['brand', get('brand')],
    get('series') && ['series', `Series: ${get('series')}`],
    (get('minPrice') || get('maxPrice')) && ['price', `${get('minPrice') ? formatRM(get('minPrice')) : 'RM 0'} – ${get('maxPrice') ? formatRM(get('maxPrice')) : 'any'}`],
    conditions.length && ['condition', `${conditions.length} condition${conditions.length > 1 ? 's' : ''}`],
    get('negotiable') && ['negotiable', 'Accepts offers'],
  ].filter(Boolean);
  const removeChip = (k) => k === 'price' ? setFilters({ minPrice: '', maxPrice: '' }) : setFilters({ [k]: '' });

  const heading = search ? `Results for “${search}”`
    : get('subtype') ? TOY_SUBTYPES.find(s => s.val === get('subtype'))?.label
    : get('type') === 'spare_part' ? 'Spare parts' : get('type') === 'whole_toy' ? 'Whole toys'
    : get('brand') || 'All listings';
  const typeKey = get('type') || 'all';

  const filterPanel = <FilterPanel get={get} setFilters={setFilters} conditions={conditions} seriesOptions={seriesOptions} />;

  return (
    <div className="container-page py-6" style={{ '--cat': typeKey === 'spare_part' ? '#FF8A3D' : typeKey === 'whole_toy' ? '#E9483B' : '#2F62E6' }}>
      <CategoryBanner type={typeKey} search={search} total={total} loading={loading} brand={get('brand')} onBrand={b => setFilters({ brand: b, series: '' })} />

      <div className="grid gap-8 lg:grid-cols-[260px_1fr] mt-7">
        <aside className="hidden lg:block">
          <div className="filter-card sticky top-[calc(var(--header-h,64px)+16px)] max-h-[calc(100vh-var(--header-h,64px)-32px)] overflow-y-auto">{filterPanel}</div>
        </aside>

        <div className="min-w-0">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="results-title m-0">{heading}</h2>
              <span className="results-count" aria-live="polite">{loading ? 'Loading…' : `${total.toLocaleString('en-MY')} result${total !== 1 ? 's' : ''}`}</span>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setShowFilters(true)} className="btn-outline lg:hidden"><SlidersHorizontal size={16} /> Filters{chips.length ? ` (${chips.length})` : ''}</button>
              <label htmlFor="sort" className="sr-only">Sort by</label>
              <select id="sort" value={sort} onChange={e => setFilters({ sort: e.target.value })} className="input pill-select w-auto">
                {(search ? [{ val: 'relevance', label: 'Best match' }, ...SORTS] : SORTS).map(s => <option key={s.val} value={s.val}>{s.label}</option>)}
              </select>
            </div>
          </div>

          {chips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-5">
              {chips.map(([k, label]) => (
                <button key={k} onClick={() => removeChip(k)} className="filter-chip" aria-label={`Remove filter ${label}`}>
                  {label} <X size={12} strokeWidth={2.6} />
                </button>
              ))}
              <button onClick={() => setParams({})} className="text-xs font-semibold underline" style={{ color: 'var(--brown-mid)' }}>Clear all</button>
            </div>
          )}

          {error && <p className="text-sm mb-4" role="alert" style={{ color: 'var(--danger)' }}>{error}</p>}

          {loading ? (
            <div className="grid gap-3 md:gap-4 grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 12 }).map((_, i) => <div key={i} className="skeleton aspect-[3/4]" />)}
            </div>
          ) : listings.length === 0 ? (
            <div className="card text-center py-14 max-w-xl mx-auto">
              <GlossyTile icon={SearchX} tone="amber" size={56} className="mb-4" />
              <h2 className="text-lg font-semibold">No listings match your search</h2>
              <p className="text-sm mt-1" style={{ color: 'var(--brown-mid)' }}>
                Try removing a filter, or create a Want-to-Buy alert and we will notify you when a match is listed.
              </p>
              <button onClick={() => setShowWTB(true)} className="btn-primary mt-6"><Bell size={16} /> Create WTB alert</button>
            </div>
          ) : (
            <>
              <div className="grid gap-3 md:gap-4 grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                {listings.map((l, i) => (
                  <div key={l.id} className="reveal" style={{ transitionDelay: `${(i % 4) * 70 + Math.min(Math.floor(i / 4), 3) * 40}ms` }}>
                    <ListingCard listing={l} onOpen={onOpen} />
                  </div>
                ))}
              </div>
              <div className="wtb-strip mt-10">
                <span className="wtb-strip-bell" aria-hidden><Bell size={20} strokeWidth={2.4} /></span>
                <div className="min-w-0">
                  <p className="wtb-strip-title m-0">Can’t find <em>your piece</em>?</p>
                  <p className="wtb-strip-sub m-0">Set a Want-to-Buy alert and we will tell you the moment it is listed.</p>
                </div>
                <button onClick={() => setShowWTB(true)} className="btn-arcade">Create alert <Bell size={16} strokeWidth={2.6} /></button>
              </div>
            </>
          )}

          {totalPages > 1 && !loading && (
            <nav className="flex justify-center items-center gap-1 mt-10" aria-label="Pagination">
              <button className="btn-outline px-2.5" disabled={page <= 1} onClick={() => setFilters({ page: String(page - 1) })} aria-label="Previous page"><ChevronLeft size={16} /></button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setFilters({ page: String(p) })} aria-current={p === page ? 'page' : undefined} className={p === page ? 'btn-primary px-3.5' : 'btn-ghost px-3.5'}>{p}</button>
              ))}
              <button className="btn-outline px-2.5" disabled={page >= totalPages} onClick={() => setFilters({ page: String(page + 1) })} aria-label="Next page"><ChevronRight size={16} /></button>
            </nav>
          )}
        </div>
      </div>

      {showFilters && (
        <Modal title="Filters" onClose={() => setShowFilters(false)}
          footer={<><button onClick={() => setParams(search ? { search } : {})} className="btn-outline">Clear</button><button onClick={() => setShowFilters(false)} className="btn-primary">Show {total} results</button></>}>
          {filterPanel}
        </Modal>
      )}
      {showWTB && <WTBForm onClose={() => setShowWTB(false)} />}
    </div>
  );
}

function FilterPanel({ get, setFilters, conditions, seriesOptions }) {
  const [min, setMin] = useState(get('minPrice'));
  const [max, setMax] = useState(get('maxPrice'));
  useEffect(() => { setMin(get('minPrice')); setMax(get('maxPrice')); }, [get('minPrice'), get('maxPrice')]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleCondition = (val) => {
    const next = conditions.includes(val) ? conditions.filter(c => c !== val) : [...conditions, val];
    setFilters({ condition: next.join(',') });
  };

  return (
    <div className="space-y-6 text-sm">
      <Group title="Category">
        {LISTING_TYPES.map(t => (
          <Radio key={t.val || 'all'} name="type" checked={get('type') === t.val} onChange={() => setFilters({ type: t.val, subtype: '' })}>{t.label}</Radio>
        ))}
        {get('type') !== 'spare_part' && <div className="pl-4 mt-1 space-y-1 border-l" style={{ borderColor: 'var(--line)' }}>
          {TOY_SUBTYPES.filter(s => s.val).map(s => (
            <Radio key={s.val} name="subtype" checked={get('subtype') === s.val} onChange={() => setFilters({ type: 'whole_toy', subtype: get('subtype') === s.val ? '' : s.val })}>{s.label}</Radio>
          ))}
        </div>}
      </Group>

      <Group title="Brand">
        <select value={get('brand')} onChange={e => setFilters({ brand: e.target.value, series: '' })} className="input py-2" aria-label="Brand">
          <option value="">All brands</option>
          {BRANDS.map(b => <option key={b}>{b}</option>)}
        </select>
        {seriesOptions.length > 0 && (
          <select value={get('series')} onChange={e => setFilters({ series: e.target.value })} className="input py-2 mt-2" aria-label="Series">
            <option value="">All series</option>
            {seriesOptions.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        )}
      </Group>

      <Group title="Price (RM)">
        <form onSubmit={e => { e.preventDefault(); setFilters({ minPrice: min, maxPrice: max }); }} className="flex items-center gap-2">
          <input type="number" min="0" inputMode="decimal" placeholder="Min" aria-label="Minimum price" value={min} onChange={e => setMin(e.target.value)} className="input py-2" />
          <span style={{ color: 'var(--brown-lt)' }}>–</span>
          <input type="number" min="0" inputMode="decimal" placeholder="Max" aria-label="Maximum price" value={max} onChange={e => setMax(e.target.value)} className="input py-2" />
          <button type="submit" className="btn-outline px-3 py-2">Go</button>
        </form>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {[['Under RM 20', '', '20'], ['RM 20–100', '20', '100'], ['RM 100+', '100', '']].map(([l, a, b]) => (
            <button key={l} onClick={() => setFilters({ minPrice: a, maxPrice: b })}
              className={`price-chip ${get('minPrice') === a && get('maxPrice') === b ? 'is-on' : ''}`}>{l}</button>
          ))}
        </div>
      </Group>

      <Group title="Condition">
        {CONDITIONS.map(c => (
          <label key={c.val} className="flex items-center gap-2.5 py-1 cursor-pointer">
            <input type="checkbox" checked={conditions.includes(c.val)} onChange={() => toggleCondition(c.val)} className="w-4 h-4 accent-[#2F62E6]" />
            {c.label}
          </label>
        ))}
      </Group>

      <Group title="Deal">
        <label className="flex items-center gap-2.5 py-1 cursor-pointer">
          <input type="checkbox" checked={get('negotiable') === '1'} onChange={e => setFilters({ negotiable: e.target.checked ? '1' : '' })} className="w-4 h-4 accent-[#2F62E6]" />
          Accepts offers
        </label>
      </Group>
    </div>
  );
}

function Group({ title, children }) {
  return (
    <fieldset>
      <legend className="filter-legend">{title}</legend>
      <div className="space-y-1">{children}</div>
    </fieldset>
  );
}

function Radio({ name, checked, onChange, children }) {
  return (
    <label className="flex items-center gap-2.5 py-1 cursor-pointer">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="w-4 h-4 accent-[#2F62E6]" />
      <span style={{ fontWeight: checked ? 600 : 400 }}>{children}</span>
    </label>
  );
}
