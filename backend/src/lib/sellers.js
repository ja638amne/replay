// Batch lookup of seller profile info (rating, verified) to enrich listings.
const { db } = require('./firebase');

async function getSellerInfo(sellerIds) {
  const ids = [...new Set(sellerIds.filter(Boolean))];
  if (!ids.length) return {};
  const refs = ids.map(id => db.collection('users').doc(id));
  const docs = await db.getAll(...refs);
  const out = {};
  docs.forEach(d => {
    const u = d.exists ? d.data() : {};
    out[d.id] = {
      verified:    !!u.verified,
      ratingAvg:   u.ratingCount ? Math.round((u.ratingSum / u.ratingCount) * 10) / 10 : null,
      ratingCount: u.ratingCount || 0,
      username:    u.username || '',
      displayName: u.displayName || '',
    };
  });
  return out;
}

/** Adds sellerVerified / sellerRating / sellerRatingCount (live values) to listing objects. */
async function enrichListings(listings) {
  const info = await getSellerInfo(listings.map(l => l.sellerId));
  const now = Date.now();
  return listings.map(l => {
    const s = info[l.sellerId] || {};
    const reservedMs = l.reservedUntil?.toMillis ? l.reservedUntil.toMillis() : 0;
    const { reservedBy, reservedCheckoutId, ...rest } = l; // never expose who reserved it
    return {
      ...rest,
      sellerVerified:    s.verified ?? !!l.sellerVerified,
      sellerUsername:    s.username || l.sellerUsername || '',
      sellerRating:      s.ratingAvg ?? null,
      sellerRatingCount: s.ratingCount || 0,
      reserved:          l.status === 'active' && reservedMs > now,
    };
  });
}

module.exports = { getSellerInfo, enrichListings };
