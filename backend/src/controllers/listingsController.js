const { waitUntil } = require('@vercel/functions');
const { db, docToObj, snapToArr } = require('../lib/firebase');
const { FieldValue } = require('firebase-admin/firestore');
const matchService = require('../services/matchService');
const { enrichListings } = require('../lib/sellers');
const { normalize, coverage, toMillis } = require('../lib/util');

const SEARCH_FIELDS = l => [l.title, l.brand, l.series, l.partName, l.parentToy, l.description].filter(Boolean).join(' ');

function relevance(listing, query) {
  const hay = SEARCH_FIELDS(listing);
  const q = normalize(query);
  const exact = normalize(hay).includes(q) ? 1 : 0;
  const titleCov = coverage(query, `${listing.title} ${listing.partName || ''} ${listing.parentToy || ''}`);
  return exact * 0.5 + titleCov * 0.35 + coverage(query, hay) * 0.15;
}

async function getListings(req, res) {
  try {
    const { type, subtype, brand, search, series } = req.query;
    const pageNum  = Math.max(1, parseInt(req.query.page, 10)  || 1);
    const pageSize = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const sort     = req.query.sort || (search ? 'relevance' : 'newest');

    // Fetch active listings — filter/sort in JS to avoid composite index requirements
    const snapshot = await db.collection('listings').where('status', '==', 'active').get();
    let data = snapToArr(snapshot);

    if (type)    data = data.filter(l => l.listingType === type);
    if (subtype) data = data.filter(l => l.toySubtype  === subtype);
    if (brand)   data = data.filter(l => l.brand       === brand);
    const minPrice = parseFloat(req.query.minPrice), maxPrice = parseFloat(req.query.maxPrice);
    if (!Number.isNaN(minPrice)) data = data.filter(l => Number(l.price) >= minPrice);
    if (!Number.isNaN(maxPrice)) data = data.filter(l => Number(l.price) <= maxPrice);
    if (req.query.condition) {
      const wanted = new Set(String(req.query.condition).split(','));
      data = data.filter(l => wanted.has(l.condition));
    }
    if (req.query.negotiable === '1') data = data.filter(l => l.isNegotiable);
    if (req.query.seller) data = data.filter(l => l.sellerId === req.query.seller);

    // Series facet is computed before the series filter so the dropdown keeps all options.
    const seriesFacet = [...new Set(data.map(l => l.series).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    if (series)  data = data.filter(l => normalize(l.series) === normalize(series));

    if (search) {
      const q = normalize(search);
      data = data
        .map(l => ({ l, score: relevance(l, search), hit: normalize(SEARCH_FIELDS(l)).includes(q) || coverage(search, SEARCH_FIELDS(l)) >= 0.6 }))
        .filter(x => x.hit)
        .map(x => ({ ...x.l, _score: x.score }));
    }

    const SORTERS = {
      newest:     (a, b) => toMillis(b.createdAt) - toMillis(a.createdAt),
      price_asc:  (a, b) => Number(a.price) - Number(b.price),
      price_desc: (a, b) => Number(b.price) - Number(a.price),
      popular:    (a, b) => (b.views || 0) - (a.views || 0) || toMillis(b.createdAt) - toMillis(a.createdAt),
      relevance:  (a, b) => (b._score || 0) - (a._score || 0) || toMillis(b.createdAt) - toMillis(a.createdAt),
    };
    data.sort(SORTERS[sort] || SORTERS.newest);

    const total  = data.length;
    const offset = (pageNum - 1) * pageSize;
    const page   = await enrichListings(data.slice(offset, offset + pageSize).map(({ _score, ...l }) => l));

    // Search analytics (Objective iii): log first-page searches / filtered browses.
    let searchLogId = null;
    if (pageNum === 1 && (search || brand || series || subtype)) {
      try {
        const ref = await db.collection('search_logs').add({
          query: search ? String(search).slice(0, 100) : '',
          filters: { type: type || null, subtype: subtype || null, brand: brand || null, series: series || null },
          resultCount: total,
          userId: req.user?.uid || null,
          clicked: false,
          createdAt: FieldValue.serverTimestamp(),
        });
        searchLogId = ref.id;
      } catch (e) { console.error('[search_logs]', e.message); }
    }

    res.json({ data: page, total, page: pageNum, limit: pageSize, facets: { series: seriesFacet }, searchLogId });
  } catch (err) {
    console.error('[listingsController.getListings]', err.message);
    res.status(500).json({ error: 'Failed to fetch listings' });
  }
}

async function getMyListings(req, res) {
  try {
    const snapshot = await db.collection('listings').where('sellerId', '==', req.user.uid).get();
    const data = snapToArr(snapshot).sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    res.json({ data: await enrichListings(data) });
  } catch (err) {
    console.error('[listingsController.getMyListings]', err.message);
    res.status(500).json({ error: 'Failed to fetch your listings' });
  }
}

async function getListingById(req, res) {
  try {
    const ref = db.collection('listings').doc(req.params.id);
    const doc = await ref.get();
    const data = docToObj(doc);
    if (!data || data.status === 'removed') {
      return res.status(404).json({ error: 'Listing not found' });
    }
    // Count views from other users only (best effort).
    if (data.status === 'active' && req.user?.uid !== data.sellerId) {
      ref.update({ views: FieldValue.increment(1) }).catch(() => {});
      data.views = (data.views || 0) + 1;
    }
    const [enriched] = await enrichListings([data]);
    res.json({ data: enriched });
  } catch (err) {
    console.error('[listingsController.getListingById]', err.message);
    res.status(500).json({ error: 'Failed to fetch listing' });
  }
}

/** Price guide + similar listings + other parts for the same toy. */
async function getListingInsights(req, res) {
  try {
    const doc = await db.collection('listings').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: 'Listing not found' });
    const listing = { id: doc.id, ...doc.data() };
    const toyName = listing.parentToy || listing.series || listing.title;

    const [activeSnap, ordersSnap] = await Promise.all([
      db.collection('listings').where('status', '==', 'active').get(),
      db.collection('orders').where('brand', '==', listing.brand || '').get(),
    ]);
    const active = snapToArr(activeSnap).filter(l => l.id !== listing.id);

    // Price guide from completed sales of comparable items (same type + brand + similar toy/part).
    const comparable = o => o.listingType === listing.listingType && ['paid', 'shipped', 'completed'].includes(o.status)
      && (listing.listingType !== 'spare_part' || coverage(listing.partName || '', `${o.partName || ''} ${o.listingTitle || ''}`) >= 0.5);
    let prices = snapToArr(ordersSnap).filter(comparable).map(o => Number(o.amount)).filter(n => n > 0);
    let basis = 'sold';
    if (prices.length < 2) {
      prices = active.filter(l => l.listingType === listing.listingType && l.brand === listing.brand).map(l => Number(l.price));
      basis = 'asking';
    }
    prices.sort((a, b) => a - b);
    const priceGuide = prices.length >= 2 ? {
      basis, count: prices.length, min: prices[0], max: prices[prices.length - 1],
      median: prices.length % 2 ? prices[(prices.length - 1) / 2] : (prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2,
    } : null;

    const otherParts = active
      .filter(l => l.listingType === 'spare_part' && coverage(toyName, `${l.parentToy || ''} ${l.series || ''} ${l.title}`) >= 0.5)
      .slice(0, 4);
    const otherIds = new Set(otherParts.map(l => l.id));
    const similar = active
      .filter(l => !otherIds.has(l.id) && l.listingType === listing.listingType && l.brand === listing.brand)
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt))
      .slice(0, 4);

    res.json({ priceGuide, otherParts: await enrichListings(otherParts), similar: await enrichListings(similar) });
  } catch (err) {
    console.error('[listingsController.getListingInsights]', err.message);
    res.status(500).json({ error: 'Failed to load listing insights' });
  }
}

async function createListing(req, res) {
  try {
    const {
      listing_type, toy_subtype, parent_toy, part_name, series,
      is_negotiable, title, description, brand,
      price, condition, location, image_urls,
    } = req.body;

    const sellerDoc = await db.collection('users').doc(req.user.uid).get();
    const seller    = sellerDoc.exists ? sellerDoc.data() : {};
    if (seller.role !== 'seller') {
      return res.status(403).json({ error: 'Only seller accounts can create listings.' });
    }

    const payload = {
      title, description, brand,
      price:          Math.round(Number(price) * 100) / 100,
      condition, location,
      listingType:    listing_type,
      series:         series || null,
      isNegotiable:   is_negotiable === true || is_negotiable === 'true',
      imageUrls:      Array.isArray(image_urls) ? image_urls.slice(0, 3) : [],
      sellerId:       req.user.uid,
      sellerName:     seller.displayName || seller.username || 'Seller',
      sellerUsername: seller.username || '',
      sellerVerified: !!seller.verified,
      status:         'active',
      views:          0,
      ...(listing_type === 'whole_toy'  && { toySubtype: toy_subtype }),
      ...(listing_type === 'spare_part' && { parentToy: parent_toy, partName: part_name }),
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    const ref  = await db.collection('listings').add(payload);
    const snap = await ref.get();
    const data = { id: snap.id, ...snap.data() };

    // respond straight away; waitUntil keeps a serverless function alive until matching and its emails finish
    waitUntil(matchService.runMatchingForListing(data).catch(err => console.error('[matchService] async error:', err.message)));

    res.status(201).json({ data });
  } catch (err) {
    console.error('[listingsController.createListing]', err.message);
    res.status(500).json({ error: 'Failed to create listing' });
  }
}

async function updateListing(req, res) {
  try {
    const ref = db.collection('listings').doc(req.params.id);
    const doc = await ref.get();
    if (!doc.exists || doc.data().sellerId !== req.user.uid) {
      return res.status(403).json({ error: 'Not authorized or listing not found' });
    }
    if (doc.data().status === 'sold') return res.status(400).json({ error: 'Sold listings cannot be edited.' });

    const { title, description, price, is_negotiable, status, location, series } = req.body;
    const updates = {};
    if (title         !== undefined) updates.title        = title;
    if (description   !== undefined) updates.description  = description;
    if (price         !== undefined) updates.price        = Math.round(Number(price) * 100) / 100;
    if (is_negotiable !== undefined) updates.isNegotiable = Boolean(is_negotiable);
    if (status        !== undefined) updates.status       = status;
    if (location      !== undefined) updates.location     = location;
    if (series        !== undefined) updates.series       = series || null;
    updates.updatedAt = FieldValue.serverTimestamp();

    await ref.update(updates);
    const updated = await ref.get();
    res.json({ data: { id: updated.id, ...updated.data() } });
  } catch (err) {
    console.error('[listingsController.updateListing]', err.message);
    res.status(500).json({ error: 'Failed to update listing' });
  }
}

async function deleteListing(req, res) {
  try {
    const ref = db.collection('listings').doc(req.params.id);
    const doc = await ref.get();
    if (!doc.exists || doc.data().sellerId !== req.user.uid) {
      return res.status(403).json({ error: 'Not authorized or listing not found' });
    }
    if (doc.data().status === 'sold') return res.status(400).json({ error: 'Sold listings cannot be removed.' });
    await ref.update({ status: 'removed', updatedAt: FieldValue.serverTimestamp() });
    res.status(204).send();
  } catch (err) {
    console.error('[listingsController.deleteListing]', err.message);
    res.status(500).json({ error: 'Failed to delete listing' });
  }
}

module.exports = { getListings, getMyListings, getListingById, getListingInsights, createListing, updateListing, deleteListing };
