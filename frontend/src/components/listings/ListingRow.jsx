import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import ListingCard from './ListingCard';

/** Horizontally scrolling row of listing cards, like marketplace app home feeds. */
export default function ListingRow({ title, subtitle, to, items, loading, emptyText = 'Nothing here yet.' }) {
  const scroller = useRef(null);
  const scroll = (dir) => scroller.current?.scrollBy({ left: dir * scroller.current.clientWidth * 0.85, behavior: 'smooth' });

  return (
    <section className="py-6 reveal">
      <div className="flex items-end justify-between gap-4 mb-3">
        <div className="min-w-0">
          <h2 className="text-lg md:text-xl font-bold m-0">{title}</h2>
          {subtitle && <p className="text-sm m-0" style={{ color: 'var(--brown-mid)' }}>{subtitle}</p>}
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          {to && <Link to={to} className="text-sm font-semibold no-underline hover:underline inline-flex items-center gap-1 mr-2">See all <ArrowRight size={14} /></Link>}
          <button onClick={() => scroll(-1)} className="btn-outline px-2 py-1.5 hidden md:inline-flex" aria-label={`Scroll ${title} left`}><ChevronLeft size={16} /></button>
          <button onClick={() => scroll(1)} className="btn-outline px-2 py-1.5 hidden md:inline-flex" aria-label={`Scroll ${title} right`}><ChevronRight size={16} /></button>
        </div>
      </div>

      <div ref={scroller} className="flex gap-3 md:gap-4 overflow-x-auto snap-x snap-mandatory pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton flex-shrink-0 w-[46%] sm:w-[31%] md:w-[23%] lg:w-[18.5%] aspect-[3/4]" />)
          : items.length === 0
            ? <p className="text-sm py-8 m-0" style={{ color: 'var(--brown-mid)' }}>{emptyText}</p>
            : items.map((l, i) => (
              <div key={l.id} className="flex-shrink-0 snap-start w-[46%] sm:w-[31%] md:w-[23%] lg:w-[18.5%] reveal" style={{ transitionDelay: `${Math.min(i, 6) * 70}ms` }}>
                <ListingCard listing={l} />
              </div>
            ))}
      </div>
    </section>
  );
}
