import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LogIn } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import ClawHero from '../components/landing/ClawHero';
import WhyStory from '../components/landing/WhyStory';
import CardRing from '../components/landing/CardRing';

/**
 * Public landing page ("/"):
 *  1. Claw-machine hero — crates are the navigation
 *  2. Why story — three chapters (spare parts, wanted alerts, safe trading) with app previews
 *  3. Card ring — listings orbit in 3D
 *  4. Sign-up
 */
export default function Landing() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  useEffect(() => { api.get('/api/listings?limit=12').then(r => setListings(r.data || [])).catch(() => {}); }, []);
  // Deep link: /#fresh jumps to the card ring once it has rendered.
  useEffect(() => {
    if (listings.length && window.location.hash === '#fresh') {
      requestAnimationFrame(() => document.getElementById('fresh')?.scrollIntoView({ block: 'start' }));
    }
  }, [listings.length]);

  return (
    <div>
      <ClawHero user={user} />

      <WhyStory />

      {listings.length > 0 && <CardRing listings={listings} />}

      {/* closing call to action: an arcade marquee sign */}
      <section className="container-page py-16 md:py-20">
        <div className="marquee-sign reveal">
          <div className="marquee-bulbs" aria-hidden>{Array.from({ length: 28 }).map((_, i) => <i key={i} style={{ '--k': i < 20 ? i % 10 : (i - 20) % 4 }} />)}</div>
          <div className="marquee-inner">
            <p className="ring-eyebrow m-0"><span className="ring-live" /> Free to join</p>
            <h2 className="marquee-title m-0">Ready to <em>complete</em> your collection?</h2>
            <p className="marquee-sub m-0">Join in under a minute. Buyers and sellers welcome.</p>
            {user
              ? <Link to="/home" className="btn-arcade no-underline">Go to marketplace <ArrowRight size={18} strokeWidth={2.6} /></Link>
              : <div className="flex justify-center flex-wrap items-center gap-3">
                  <Link to="/register" className="btn-arcade no-underline">Create free account <ArrowRight size={18} strokeWidth={2.6} /></Link>
                  <Link to="/login" className="btn-pill-light no-underline"><LogIn size={17} strokeWidth={2.4} /> Log in</Link>
                </div>}
          </div>
        </div>
      </section>
    </div>
  );
}
