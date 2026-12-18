import { Link } from 'react-router-dom';
import { Package, Wrench, ArrowRight } from 'lucide-react';
import { formatRM } from '../../lib/constants';

/**
 * "Insane hero" style section: listing cards orbit the headline on a tilted 3D ring.
 * Hover pauses the spin; every card is a real, clickable listing.
 */
export default function CardRing({ listings = [] }) {
  const items = listings.slice(0, 12);
  const n = Math.max(items.length, 6);
  const cardW = 170;
  const radius = Math.round((cardW / 2) / Math.tan(Math.PI / n)) + 40;

  return (
    <section id="fresh" className="ring-stage relative">
      {/* cloud bank over the seam with the story stage above, so the sky flows into this section */}
      <div className="ring-clouds" aria-hidden><span /><span /></div>
      <div className="container-page relative z-10 pt-16 md:pt-20 text-center pointer-events-none">
        <p className="ring-eyebrow m-0"><span className="ring-live" /> Just listed</p>
        <h2 className="ring-title m-0 mt-4">FRESH ON <span>RE:PLAY</span></h2>
      </div>
      <div className="ring-scene" style={{ '--radius': `${radius}px` }}>
        <div className="ring-space">
        {/* note: not named "ring" — that is a Tailwind utility which draws a blue outline */}
        <div className="card-orbit" style={{ animationDuration: `${Math.max(28, n * 3.5)}s` }}>
          {items.map((l, i) => (
            <Link key={l.id} to={`/listings/${l.id}`} className="ring-card no-underline"
              style={{ transform: `rotateY(${(360 / n) * i}deg) translateZ(var(--radius))`, width: cardW }}>
              <span className="ring-img">
                {l.imageUrls?.[0]
                  ? <img src={l.imageUrls[0]} alt="" loading="lazy" />
                  : (l.listingType === 'spare_part' ? <Wrench size={30} strokeWidth={1.5} /> : <Package size={30} strokeWidth={1.5} />)}
              </span>
              <span className="block px-3 pt-2 text-[13px] font-semibold leading-tight line-clamp-2" style={{ color: 'var(--brown)' }}>{l.title}</span>
              <span className="block px-3 pb-3 pt-1 text-sm font-bold" style={{ color: 'var(--brown)' }}>{formatRM(l.price)}</span>
            </Link>
          ))}
        </div>
        </div>
      </div>
      <div className="container-page relative z-10 pb-20 text-center">
        <Link to="/listings" className="btn-arcade no-underline">See everything for sale <ArrowRight size={18} strokeWidth={2.6} /></Link>
      </div>
      {/* same silver rail + arcade bulbs as the claw machine, closing the blue section */}
      <div className="claw-base" aria-hidden>{Array.from({ length: 24 }).map((_, i) => <i key={i} />)}</div>
    </section>
  );
}
