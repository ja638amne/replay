import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { BadgeCheck, MapPin, Calendar, Store, Star, Package } from 'lucide-react';
import { api } from '../lib/api';
import { timeAgo } from '../lib/constants';
import { formatDate } from '../components/ui/DataTable';
import { Stars } from '../components/ui/Stars';
import ListingCard from '../components/listings/ListingCard';
import { EmptyState, Tabs } from '../components/ui/Dashboard';
import { PageSpinner } from '../components/ui/Spinner';

export default function SellerProfile() {
  const { username } = useParams();
  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('listings');

  useEffect(() => {
    api.get(`/api/profile/${encodeURIComponent(username)}`)
      .then(r => { setProfile(r.data); return api.get(`/api/orders/reviews/seller/${r.data.uid}`); })
      .then(r => setReviews(r.data || []))
      .catch(err => setError(err.status === 404 ? 'This seller could not be found.' : err.message));
  }, [username]);

  if (error) return <div className="container-page py-24"><EmptyState icon={Store} title="Seller not found" text={error} action={<Link to="/listings" className="btn-primary no-underline">Browse listings</Link>} /></div>;
  if (!profile) return <PageSpinner />;

  const initials = (profile.displayName || profile.username || '?').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="container-page py-8 md:py-10">
      <div className="page-banner" style={{ alignItems: 'center', justifyContent: 'flex-start' }}>
        <div className="w-20 h-20 flex-shrink-0 overflow-hidden flex items-center justify-center text-2xl font-bold"
          style={{ borderRadius: 999, background: 'linear-gradient(180deg,#FFE58A,#FFC93C)', color: '#3A2208', boxShadow: '0 4px 0 #C4860A' }}>
          {profile.avatarUrl ? <img src={profile.avatarUrl} alt="" className="w-full h-full object-cover" /> : initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="section-label">Shop</p>
          <h1 className="page-banner-title flex items-center gap-2">
            {profile.displayName || profile.username}
            {profile.verified && <BadgeCheck size={24} style={{ color: '#6FE0A0' }} aria-label="Verified seller" />}
          </h1>
          <p className="page-banner-sub" style={{ marginTop: '.2rem' }}>@{profile.username}</p>
          <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-sm" style={{ color: 'rgba(255,255,255,.88)' }}>
            <Stars value={profile.ratingAvg} count={profile.ratingCount} />
            <span className="inline-flex items-center gap-1"><Package size={14} /> {profile.salesCount} sold</span>
            {profile.location && <span className="inline-flex items-center gap-1"><MapPin size={14} />{profile.location}</span>}
            {profile.createdAt && <span className="inline-flex items-center gap-1"><Calendar size={14} /> Joined {formatDate(profile.createdAt)}</span>}
          </div>
          {profile.bio && <p className="text-sm mt-3 mb-0" style={{ color: '#fff' }}>{profile.bio}</p>}
        </div>
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[
        { key: 'listings', label: 'Listings', icon: Store, count: profile.listings.length },
        { key: 'reviews',  label: 'Reviews',  icon: Star,  count: reviews.length },
      ]} />

      <div className="pt-6">
        {tab === 'listings' && (profile.listings.length === 0
          ? <EmptyState icon={Store} title="No active listings" text="This seller has nothing for sale right now." />
          : <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">{profile.listings.map(l => <ListingCard key={l.id} listing={l} />)}</div>)}

        {tab === 'reviews' && (reviews.length === 0
          ? <EmptyState icon={Star} title="No reviews yet" text="Reviews appear after buyers receive their orders." />
          : <div className="space-y-3 max-w-3xl">
              {reviews.map(r => (
                <div key={r.id || r.orderId} className="card p-4">
                  <div className="flex items-center justify-between gap-3">
                    <Stars value={r.rating} count={1} showCount={false} />
                    <span className="text-xs" style={{ color: 'var(--brown-lt)' }}>{timeAgo(r.createdAt)}</span>
                  </div>
                  {r.comment && <p className="text-sm mt-2 mb-0">{r.comment}</p>}
                  <p className="text-xs mt-2 mb-0" style={{ color: 'var(--brown-mid)' }}>{r.buyerName} · bought {r.listingTitle}</p>
                </div>
              ))}
            </div>)}
      </div>
    </div>
  );
}
