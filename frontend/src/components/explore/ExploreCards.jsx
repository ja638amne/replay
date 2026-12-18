import { Link } from 'react-router-dom';
import { BadgeCheck, MapPin, Star, Puzzle, Users, BookOpen, Clock } from 'lucide-react';
import { formatRM } from '../../lib/constants';

export const brandPath = (brand) => `/brands/${encodeURIComponent(brand)}`;
export const toyPath = (brand, toy) => `/toys/${encodeURIComponent(brand)}/${encodeURIComponent(toy)}`;
const BRAND_TINT = { Transformer: '#E6EEFC', Gundam: '#FDEBE3', LEGO: '#FFF3C7', 'Hot Wheels': '#E3F4EA', Beyblade: '#F1E6FA', Tamagotchi: '#FCE8EA', Digimon: '#E6EEFC', Furby: '#FFF3C7', Other: '#EFE8DC' };
export const brandTint = (b) => BRAND_TINT[b] || '#EFE8DC';

export function BrandBadge({ brand, size = 48, onTint = false }) {
  return (
    <span className="flex items-center justify-center font-extrabold flex-shrink-0"
      style={{ width: size, height: size, fontSize: size / 3.4, borderRadius: 999,
        color: onTint ? '#3A2208' : 'var(--brown)',
        background: onTint ? 'linear-gradient(180deg, #FFE58A, #FFC93C)' : brandTint(brand),
        boxShadow: onTint ? '0 4px 0 #C4860A, 0 10px 20px rgba(12,28,110,.3)' : 'none' }}>
      {brand.split(' ').map(w => w[0]).join('').slice(0, 2)}
    </span>
  );
}

export function ToyCard({ toy }) {
  return (
    <Link to={toyPath(toy.brand, toy.toy)} className="product-card block no-underline p-4">
      <div className="flex items-center gap-3">
        {toy.image
          ? <img src={toy.image} alt="" className="w-12 h-12 object-cover flex-shrink-0" style={{ borderRadius: 'var(--radius-md)' }} />
          : <span className="w-12 h-12 flex items-center justify-center flex-shrink-0" style={{ background: brandTint(toy.brand), borderRadius: 'var(--radius-md)' }}><Puzzle size={20} /></span>}
        <div className="min-w-0">
          <p className="text-xs m-0" style={{ color: 'var(--brown-mid)' }}>{toy.brand}</p>
          <p className="font-semibold m-0 truncate">{toy.toy}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 mt-3">
        {toy.parts > 0 && <span className="badge-spare">{toy.parts} part{toy.parts > 1 ? 's' : ''}</span>}
        {toy.listings - toy.parts > 0 && <span className="badge-neutral">{toy.listings - toy.parts} set{toy.listings - toy.parts > 1 ? 's' : ''}</span>}
        {toy.wanted > 0 && <span className="badge-warning"><Users size={11} /> {toy.wanted} wanted</span>}
      </div>
      {toy.minPrice != null && <p className="text-xs mt-2 mb-0" style={{ color: 'var(--brown-mid)' }}>From <strong style={{ color: 'var(--brown)' }}>{formatRM(toy.minPrice)}</strong></p>}
    </Link>
  );
}

export function SellerCard({ seller }) {
  const initials = (seller.displayName || seller.username).split(/[\s·]+/).filter(Boolean).map(s => s[0]).join('').slice(0, 2).toUpperCase();
  return (
    <Link to={`/sellers/${seller.username}`} className="product-card block no-underline p-4">
      <div className="flex items-center gap-3">
        <span className="w-12 h-12 flex items-center justify-center text-sm font-bold flex-shrink-0" style={{ background: 'var(--butter-soft)', color: 'var(--butter-deep)', borderRadius: 999 }}>{initials}</span>
        <div className="min-w-0">
          <p className="font-semibold m-0 truncate flex items-center gap-1">{seller.displayName}{seller.verified && <BadgeCheck size={15} style={{ color: 'var(--success)' }} />}</p>
          <p className="text-xs m-0 flex items-center gap-2" style={{ color: 'var(--brown-mid)' }}>
            {seller.ratingCount ? <span className="inline-flex items-center gap-0.5"><Star size={12} style={{ color: '#C7952A', fill: '#E6B13A' }} />{seller.ratingAvg.toFixed(1)} ({seller.ratingCount})</span> : <span>New shop</span>}
            {seller.location && <span className="inline-flex items-center gap-0.5 truncate"><MapPin size={11} />{seller.location}</span>}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-3 text-center">
        <div className="py-2" style={{ background: 'var(--milk)', borderRadius: 'var(--radius-md)' }}><p className="font-bold m-0">{seller.activeCount}</p><p className="text-[11px] m-0" style={{ color: 'var(--brown-mid)' }}>for sale</p></div>
        <div className="py-2" style={{ background: 'var(--milk)', borderRadius: 'var(--radius-md)' }}><p className="font-bold m-0">{seller.salesCount}</p><p className="text-[11px] m-0" style={{ color: 'var(--brown-mid)' }}>sold</p></div>
      </div>
      {seller.brands?.length > 0 && <p className="text-xs mt-2 mb-0 truncate" style={{ color: 'var(--brown-mid)' }}>{seller.brands.join(' · ')}</p>}
    </Link>
  );
}

export function GuideCard({ guide }) {
  return (
    <Link to={`/guides/${guide.slug}`} className="product-card block no-underline">
      <div className="h-24 flex items-end p-4" style={{ background: guide.tint }}>
        <span className="badge-neutral" style={{ background: 'rgba(255,255,255,0.7)' }}><BookOpen size={11} /> {guide.category}</span>
      </div>
      <div className="p-4">
        <h3 className="text-base font-semibold leading-snug mb-1">{guide.title}</h3>
        <p className="text-sm m-0 line-clamp-2" style={{ color: 'var(--brown-mid)' }}>{guide.summary}</p>
        <p className="text-xs mt-3 mb-0 inline-flex items-center gap-1" style={{ color: 'var(--brown-lt)' }}><Clock size={12} /> {guide.minutes} min read</p>
      </div>
    </Link>
  );
}

export function SectionHead({ title, subtitle, to, linkText = 'See all' }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-3">
      <div className="min-w-0">
        <h2 className="text-lg md:text-xl font-bold m-0">{title}</h2>
        {subtitle && <p className="text-sm m-0" style={{ color: 'var(--brown-mid)' }}>{subtitle}</p>}
      </div>
      {to && <Link to={to} className="text-sm font-semibold no-underline hover:underline flex-shrink-0">{linkText} →</Link>}
    </div>
  );
}
