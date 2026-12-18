// Per-browser "recently viewed" list (a convenience only — safe if storage is unavailable).
const KEY = 'replay:recentlyViewed';
const MAX = 12;

export function getRecentlyViewed() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}

export function addRecentlyViewed(listing) {
  try {
    const slim = {
      id: listing.id, title: listing.title, price: listing.price, brand: listing.brand, series: listing.series,
      listingType: listing.listingType, toySubtype: listing.toySubtype, parentToy: listing.parentToy,
      condition: listing.condition, location: listing.location, isNegotiable: listing.isNegotiable,
      imageUrls: (listing.imageUrls || []).slice(0, 1), sellerName: listing.sellerName, sellerVerified: listing.sellerVerified,
      sellerRating: listing.sellerRating, sellerRatingCount: listing.sellerRatingCount, sellerId: listing.sellerId,
    };
    const list = [slim, ...getRecentlyViewed().filter(l => l.id !== listing.id)].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch { /* storage unavailable */ }
}

export function clearRecentlyViewed() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
