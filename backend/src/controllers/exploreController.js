// Discovery layer: explore hub, brand pages, toy "parts finder" pages and the shops directory.
const { db, snapToArr } = require('../lib/firebase');
const { enrichListings } = require('../lib/sellers');
const { normalize, coverage, toMillis } = require('../lib/util');

const SOLD = ['paid', 'shipped', 'completed'];

async function loadAll() {
  const [activeSnap, ordersSnap, alertsSnap, sellersSnap] = await Promise.all([
    db.collection('listings').where('status', '==', 'active').get(),
    db.collection('orders').get(),
    db.collection('wtb_alerts').get(),
    db.collection('users').where('role', '==', 'seller').get(),
  ]);
  return {
    active: snapToArr(activeSnap),
    sold: snapToArr(ordersSnap).filter(o => SOLD.includes(o.status)),
    alerts: snapToArr(alertsSnap).filter(a => a.isActive !== false),
    sellers: snapToArr(sellersSnap).filter(s => !s.banned),
  };
}

/** The "toy" a listing belongs to: spare parts use parentToy; whole toys use series. */
const toyOf = (l) => (l.listingType === 'spare_part' ? l.parentToy : l.series) || null;

function sellerCards(sellers, active, sold) {
  return sellers.map(s => {
    const mine = active.filter(l => l.sellerId === s.id);
    return {
      uid: s.id, username: s.username, displayName: s.displayName, location: s.location || '', verified: !!s.verified,
      ratingAvg: s.ratingCount ? Math.round((s.ratingSum / s.ratingCount) * 10) / 10 : null, ratingCount: s.ratingCount || 0,
      activeCount: mine.length, salesCount: sold.filter(o => o.sellerId === s.id).length,
      brands: [...new Set(mine.map(l => l.brand))].slice(0, 4),
      previewImages: mine.map(l => l.imageUrls?.[0]).filter(Boolean).slice(0, 3),
    };
  }).filter(s => s.username);
}

function toyCards(active, alerts, brand) {
  const map = new Map();
  const key = (b, t) => `${b}|${normalize(t)}`;
  active.filter(l => !brand || l.brand === brand).forEach(l => {
    const t = toyOf(l); if (!t) return;
    const k = key(l.brand, t);
    const c = map.get(k) || { brand: l.brand, toy: t, listings: 0, parts: 0, wanted: 0, minPrice: Infinity, image: null };
    c.listings++; if (l.listingType === 'spare_part') c.parts++;
    c.minPrice = Math.min(c.minPrice, Number(l.price));
    c.image ||= l.imageUrls?.[0] || null;
    map.set(k, c);
  });
  alerts.filter(a => !brand || a.brand === brand).forEach(a => {
    if (!a.parentToy || !a.brand) return;
    const k = key(a.brand, a.parentToy);
    const c = map.get(k) || { brand: a.brand, toy: a.parentToy, listings: 0, parts: 0, wanted: 0, minPrice: Infinity, image: null };
    c.wanted++; map.set(k, c);
  });
  return [...map.values()].map(c => ({ ...c, minPrice: Number.isFinite(c.minPrice) ? c.minPrice : null }))
    .sort((a, b) => (b.listings + b.wanted * 2) - (a.listings + a.wanted * 2));
}

/** GET /api/explore — everything the Explore hub needs in one call. */
async function getExplore(_req, res) {
  try {
    const { active, sold, alerts, sellers } = await loadAll();
    const brands = {};
    active.forEach(l => {
      const b = brands[l.brand] ||= { brand: l.brand, count: 0, spare: 0, whole: 0, minPrice: Infinity };
      b.count++; l.listingType === 'spare_part' ? b.spare++ : b.whole++;
      b.minPrice = Math.min(b.minPrice, Number(l.price));
    });
    const now = Date.now();
    res.json({
      brands: Object.values(brands).map(b => ({ ...b, minPrice: Number.isFinite(b.minPrice) ? b.minPrice : null })).sort((a, b) => b.count - a.count),
      toys: toyCards(active, alerts).slice(0, 12),
      sellers: sellerCards(sellers, active, sold).sort((a, b) => (b.ratingAvg || 0) - (a.ratingAvg || 0) || b.activeCount - a.activeCount).slice(0, 8),
      collections: {
        under20: active.filter(l => Number(l.price) < 20).length,
        newThisWeek: active.filter(l => now - toMillis(l.createdAt) < 7 * 86400000).length,
        acceptsOffers: active.filter(l => l.isNegotiable).length,
        rare: active.filter(l => ['limited_edition', 'discontinued'].includes(l.toySubtype)).length,
        brandNew: active.filter(l => l.condition === 'brand_new').length,
      },
      totals: { listings: active.length, sellers: sellers.length, wanted: alerts.length, sold: sold.length },
    });
  } catch (err) {
    console.error('[explore.getExplore]', err.message);
    res.status(500).json({ error: 'Failed to load the Explore page' });
  }
}

/** GET /api/explore/brands/:brand */
async function getBrand(req, res) {
  try {
    const brand = req.params.brand;
    const { active, sold, alerts, sellers } = await loadAll();
    const items = active.filter(l => l.brand === brand);
    const series = {};
    items.forEach(l => { if (l.series) series[l.series] = (series[l.series] || 0) + 1; });
    const byNew = (a, b) => toMillis(b.createdAt) - toMillis(a.createdAt);
    const brandSellers = sellerCards(sellers, items, sold).filter(s => s.activeCount > 0).sort((a, b) => b.activeCount - a.activeCount).slice(0, 6);
    const prices = items.map(l => Number(l.price));
    res.json({
      brand,
      stats: {
        listings: items.length, spare: items.filter(l => l.listingType === 'spare_part').length,
        whole: items.filter(l => l.listingType === 'whole_toy').length,
        sold: sold.filter(o => o.brand === brand).length, wanted: alerts.filter(a => a.brand === brand).length,
        minPrice: prices.length ? Math.min(...prices) : null, maxPrice: prices.length ? Math.max(...prices) : null,
      },
      series: Object.entries(series).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      wholeToys: await enrichListings(items.filter(l => l.listingType === 'whole_toy').sort(byNew).slice(0, 12)),
      spareParts: await enrichListings(items.filter(l => l.listingType === 'spare_part').sort(byNew).slice(0, 12)),
      toys: toyCards(active, alerts, brand).slice(0, 8),
      sellers: brandSellers,
      wanted: alerts.filter(a => a.brand === brand).slice(0, 8).map(a => ({ listingType: a.listingType, parentToy: a.parentToy || null, partName: a.partName || null, maxBudget: a.maxBudget || null, createdAt: a.createdAt })),
    });
  } catch (err) {
    console.error('[explore.getBrand]', err.message);
    res.status(500).json({ error: 'Failed to load brand page' });
  }
}

/** GET /api/explore/toys?brand=&toy= — parts finder for one toy. */
async function getToy(req, res) {
  try {
    const { brand, toy } = req.query;
    const { active, sold, alerts } = await loadAll();
    const matchesToy = (text) => coverage(toy, text || '') >= 0.75;
    const items = active.filter(l => l.brand === brand && (matchesToy(l.parentToy) || matchesToy(l.series) || matchesToy(l.title)));
    const parts = items.filter(l => l.listingType === 'spare_part');
    const sets = items.filter(l => l.listingType === 'whole_toy');
    const wanted = alerts.filter(a => a.brand === brand && a.parentToy && matchesToy(a.parentToy));
    const soldHere = sold.filter(o => o.brand === brand && (matchesToy(o.parentToy) || matchesToy(o.listingTitle)));

    // Part checklist: which named parts are available vs requested.
    const partMap = new Map();
    parts.forEach(l => { const k = normalize(l.partName); const p = partMap.get(k) || { part: l.partName, available: 0, wanted: 0, from: null }; p.available++; p.from = p.from == null ? Number(l.price) : Math.min(p.from, Number(l.price)); partMap.set(k, p); });
    wanted.forEach(a => { if (!a.partName) return; const k = normalize(a.partName); const p = partMap.get(k) || { part: a.partName, available: 0, wanted: 0, from: null }; p.wanted++; partMap.set(k, p); });

    const prices = soldHere.map(o => Number(o.amount));
    res.json({
      brand, toy,
      stats: { parts: parts.length, sets: sets.length, wanted: wanted.length, sold: soldHere.length,
        soldMin: prices.length ? Math.min(...prices) : null, soldMax: prices.length ? Math.max(...prices) : null },
      checklist: [...partMap.values()].sort((a, b) => b.available - a.available || b.wanted - a.wanted),
      parts: await enrichListings(parts),
      sets: await enrichListings(sets),
    });
  } catch (err) {
    console.error('[explore.getToy]', err.message);
    res.status(500).json({ error: 'Failed to load toy page' });
  }
}

/** GET /api/explore/sellers?sort=rating|listings|sales */
async function getSellers(req, res) {
  try {
    const { active, sold, sellers } = await loadAll();
    const sorters = {
      rating: (a, b) => (b.ratingAvg || 0) - (a.ratingAvg || 0) || b.ratingCount - a.ratingCount,
      listings: (a, b) => b.activeCount - a.activeCount,
      sales: (a, b) => b.salesCount - a.salesCount,
    };
    res.json({ data: sellerCards(sellers, active, sold).sort(sorters[req.query.sort] || sorters.rating) });
  } catch (err) {
    console.error('[explore.getSellers]', err.message);
    res.status(500).json({ error: 'Failed to load shops' });
  }
}

module.exports = { getExplore, getBrand, getToy, getSellers };
