import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Bell, CheckCircle2, Users, Circle, Puzzle, Plus } from 'lucide-react';
import { api } from '../lib/api';
import { formatRM } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import ListingCard from '../components/listings/ListingCard';
import WTBForm from '../components/wtb/WTBForm';
import { brandPath } from '../components/explore/ExploreCards';

/** Parts finder: everything Re:Play knows about one toy (parts for sale, parts wanted, complete sets). */
import { FloatingCrates } from '../components/illustrations/CrateArt';
import useParallax from '../lib/useParallax';

export default function ToyPage() {
  const { brand, toy } = useParams();
  const px = useParallax();
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [showWTB, setShowWTB] = useState(false);

  useEffect(() => {
    setData(null); setError('');
    api.get(`/api/explore/toys?brand=${encodeURIComponent(brand)}&toy=${encodeURIComponent(toy)}`).then(setData).catch(err => setError(err.message));
  }, [brand, toy]);

  const s = data?.stats;
  const sellLink = (part) => `/sell?type=spare_part&brand=${encodeURIComponent(brand)}&parent_toy=${encodeURIComponent(toy)}${part ? `&part_name=${encodeURIComponent(part)}` : ''}`;

  return (
    <div>
      <section ref={px.ref} onMouseMove={px.onMouseMove} onMouseLeave={px.onMouseLeave} className="hero-band">
        <FloatingCrates />
        <div className="container-page pt-7 pb-10">
          <nav className="hero-crumb flex items-center gap-1.5 text-sm mb-4" aria-label="Breadcrumb">
            <Link to="/explore" className="no-underline hover:underline inline-flex items-center gap-1"><ChevronLeft size={16} /> Explore</Link><span>/</span>
            <Link to={brandPath(brand)} className="no-underline hover:underline">{brand}</Link><span>/</span>
            <span style={{ color: '#fff' }}>{toy}</span>
          </nav>
          <div className="flex flex-col md:flex-row md:items-end gap-5">
            <div className="flex-1">
              <p className="section-label">Parts finder</p>
              <h1 className="hero-band-title">{toy}</h1>
              <p className="hero-band-sub">{brand}</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button onClick={() => (user ? setShowWTB(true) : navigate('/login', { state: { from: window.location.pathname } }))} className="btn-primary"><Bell size={16} /> Alert me for a part</button>
              {role === 'seller' && <Link to={sellLink()} className="btn-pill-light no-underline"><Plus size={16} /> Sell a part</Link>}
            </div>
          </div>
          {s && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
              <Stat v={s.parts} l="parts for sale" />
              <Stat v={s.sets} l="complete sets" />
              <Stat v={s.wanted} l="collectors searching" />
              <Stat v={s.soldMin != null ? `${formatRM(s.soldMin)}${s.soldMax !== s.soldMin ? `–${formatRM(s.soldMax)}` : ''}` : s.sold} l={s.soldMin != null ? 'recent sale prices' : 'sold so far'} />
            </div>
          )}
        </div>
      </section>

      <div className="container-page py-8">
        {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}
        {!data && !error && <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton aspect-[3/4]" />)}</div>}

        {data && (
          <div className="grid gap-8 lg:grid-cols-[320px_1fr] items-start">
            {/* Parts checklist */}
            <aside className="card p-0 overflow-hidden lg:sticky lg:top-[calc(var(--header-h,64px)+16px)]">
              <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--line)', background: 'var(--milk)' }}>
                <h2 className="text-base font-semibold m-0 flex items-center gap-2"><Puzzle size={17} /> Parts checklist</h2>
                <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--brown-mid)' }}>What is available and what collectors still need</p>
              </div>
              {data.checklist.length === 0
                ? <p className="text-sm p-4 m-0" style={{ color: 'var(--brown-mid)' }}>No individual parts listed or requested yet.</p>
                : data.checklist.map(p => (
                  <div key={p.part} className="flex items-center gap-3 px-4 py-3 border-b last:border-b-0" style={{ borderColor: 'var(--line)' }}>
                    {p.available ? <CheckCircle2 size={18} style={{ color: 'var(--success)' }} /> : <Circle size={18} style={{ color: 'var(--brown-lt)' }} />}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold m-0 truncate">{p.part}</p>
                      <p className="text-xs m-0" style={{ color: 'var(--brown-mid)' }}>
                        {p.available ? `${p.available} available from ${formatRM(p.from)}` : 'Not available yet'}
                        {p.wanted ? ` · ${p.wanted} wanted` : ''}
                      </p>
                    </div>
                    {!p.available && p.wanted > 0 && role === 'seller' && <Link to={sellLink(p.part)} className="btn-outline btn-sm no-underline">List</Link>}
                    {!p.available && p.wanted > 0 && role !== 'seller' && <span className="badge-warning"><Users size={11} /> {p.wanted}</span>}
                  </div>
                ))}
            </aside>

            <div className="min-w-0 space-y-10">
              <section>
                <h2 className="text-lg font-bold mb-3">Spare parts for {toy}</h2>
                {data.parts.length
                  ? <div className="grid gap-3 grid-cols-2 md:grid-cols-3">{data.parts.map(l => <ListingCard key={l.id} listing={l} />)}</div>
                  : <div className="card text-center py-8"><p className="m-0 font-semibold">No parts listed yet</p><p className="text-sm mt-1 mb-4" style={{ color: 'var(--brown-mid)' }}>Create an alert and we will notify you when one appears.</p><button onClick={() => (user ? setShowWTB(true) : navigate('/login'))} className="btn-primary"><Bell size={16} /> Create alert</button></div>}
              </section>
              {data.sets.length > 0 && (
                <section>
                  <h2 className="text-lg font-bold mb-3">Complete {toy} sets</h2>
                  <div className="grid gap-3 grid-cols-2 md:grid-cols-3">{data.sets.map(l => <ListingCard key={l.id} listing={l} />)}</div>
                </section>
              )}
            </div>
          </div>
        )}
      </div>
      {showWTB && <WTBForm onClose={() => setShowWTB(false)} />}
    </div>
  );
}

function Stat({ v, l }) {
  return (
    <div className="hero-stat"><b>{v}</b><span>{l}</span></div>
  );
}
