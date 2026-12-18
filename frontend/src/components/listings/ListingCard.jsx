import { Link, useNavigate } from 'react-router-dom';
import { Package, Wrench, Heart } from 'lucide-react';
import { CONDITION_LABEL, SUBTYPE_LABEL, formatRM } from '../../lib/constants';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';

const SUBTYPE_CLS = { limited_edition: 'badge-limited', discontinued: 'badge-discontinued', in_production: 'badge-neutral' };

/**
 * Catalogue card — kept minimal on purpose: photo, title, price, one meta line.
 * Seller, rating and timing details live on the listing page.
 * `onOpen` fires on click (search analytics). `preview` disables interactive extras.
 */
export default function ListingCard({ listing, onOpen, preview = false }) {
  const { user, isAdmin } = useAuth();
  const { wishlistIds, toggleWishlist } = useAppData();
  const navigate = useNavigate();

  const isSpare = listing.listingType === 'spare_part';
  const imgUrl  = listing.imageUrls?.[0];
  const badge   = listing.reserved ? { cls: 'badge-warning', label: 'Reserved' }
    : isSpare ? { cls: 'badge-spare', label: 'Spare part' }
    : listing.toySubtype && listing.toySubtype !== 'in_production' ? { cls: SUBTYPE_CLS[listing.toySubtype], label: SUBTYPE_LABEL[listing.toySubtype] } : null;
  const Placeholder = isSpare ? Wrench : Package;
  const saved = wishlistIds.includes(listing.id);
  const canSave = !preview && !isAdmin && user?.uid !== listing.sellerId;
  const meta = [CONDITION_LABEL[listing.condition] || listing.condition, listing.location?.split(',')[0]].filter(Boolean).join(' · ');

  function onHeart(e) {
    e.preventDefault(); e.stopPropagation();
    if (!user) { navigate('/login', { state: { from: `/listings/${listing.id}` } }); return; }
    toggleWishlist(listing.id);
  }

  return (
    <Link to={`/listings/${listing.id}`} onClick={() => onOpen?.(listing)} className="listing-card block no-underline group"
      style={{ '--card': isSpare ? '#FF8A3D' : '#E9483B' }} aria-label={`${listing.title}, ${formatRM(listing.price)}`}>
      <div className="listing-card-img aspect-square relative overflow-hidden">
        {imgUrl
          ? <img src={imgUrl} alt="" loading="lazy" className="product-card-img w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]" />
          : <div className="w-full h-full flex items-center justify-center" style={{ color: 'var(--brown-lt)' }}><Placeholder size={34} strokeWidth={1.4} /></div>}
        {badge && <span className={`${isSpare && !listing.reserved ? 'tag-spare' : badge.cls} absolute top-2.5 left-2.5`}>{badge.label}</span>}
        {canSave && (
          <button onClick={onHeart} aria-pressed={saved} aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
            className="absolute top-2 right-2 w-8 h-8 flex items-center justify-center transition-opacity opacity-90 hover:opacity-100"
            style={{ background: 'rgba(255,255,255,0.92)', borderRadius: 999, color: saved ? '#C0392B' : 'var(--brown-mid)' }}>
            <Heart size={16} style={{ fill: saved ? '#C0392B' : 'transparent' }} />
          </button>
        )}
      </div>

      <div className="pt-3 px-1 pb-1">
        <h3 className="text-sm font-semibold leading-snug line-clamp-2 m-0 min-h-[2.5em]">{listing.title}</h3>
        <p className="listing-card-price m-0 mt-1.5">{formatRM(listing.price)}</p>
        {meta && <p className="text-xs m-0 mt-0.5 truncate" style={{ color: 'var(--brown-mid)' }}>{meta}</p>}
      </div>
    </Link>
  );
}
