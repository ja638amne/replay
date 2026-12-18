// Public stats: circular-economy impact, Wanted board (aggregated WTB demand), search click logging, listing reports.
const { db, snapToArr } = require('../lib/firebase');
const { FieldValue } = require('firebase-admin/firestore');
const { normalize, toMillis } = require('../lib/util');
const { notify } = require('../services/notificationService');

/**
 * ASSUMPTION (must be justified/cited in the report): average plastic mass per item re-homed.
 * Whole toys ~0.35 kg, spare parts ~0.03 kg. Change these if you adopt different figures.
 */
const AVG_KG = { whole_toy: 0.35, spare_part: 0.03 };
const SOLD = ['paid', 'shipped', 'completed'];

function impactFrom(orders) {
  const whole = orders.filter(o => o.listingType === 'whole_toy').length;
  const parts = orders.filter(o => o.listingType === 'spare_part').length;
  const kg = whole * AVG_KG.whole_toy + parts * AVG_KG.spare_part;
  return { itemsRehomed: whole + parts, wholeToys: whole, spareParts: parts, plasticKgEstimate: Math.round(kg * 100) / 100, assumptions: AVG_KG };
}

/** GET /api/stats/impact  (platform) — and ?mine=1 with auth for the current user's buying+selling impact */
async function getImpact(req, res) {
  try {
    const snap = await db.collection('orders').get();
    const orders = snapToArr(snap).filter(o => SOLD.includes(o.status));
    const out = { platform: impactFrom(orders) };
    if (req.user && req.query.mine) {
      out.mine = {
        asBuyer:  impactFrom(orders.filter(o => o.buyerId  === req.user.uid)),
        asSeller: impactFrom(orders.filter(o => o.sellerId === req.user.uid)),
      };
    }
    res.json(out);
  } catch (err) {
    console.error('[stats.getImpact]', err.message);
    res.status(500).json({ error: 'Failed to load impact figures' });
  }
}

/** GET /api/stats/wanted — anonymous, aggregated demand from active WTB alerts (for sellers). */
async function getWantedBoard(_req, res) {
  try {
    const snap = await db.collection('wtb_alerts').get();
    const groups = new Map();
    snap.docs.forEach(d => {
      const a = d.data();
      if (a.isActive === false) return;
      const key = [a.listingType, normalize(a.brand), normalize(a.parentToy), normalize(a.partName)].join('|');
      const g = groups.get(key) || {
        listingType: a.listingType, brand: a.brand || null, parentToy: a.parentToy || null, partName: a.partName || null,
        description: a.description || null, buyers: new Set(), budgets: [], latest: 0,
      };
      g.buyers.add(a.buyerId);
      if (a.maxBudget) g.budgets.push(Number(a.maxBudget));
      g.latest = Math.max(g.latest, toMillis(a.createdAt));
      groups.set(key, g);
    });
    const data = [...groups.values()].map(g => ({
      listingType: g.listingType, brand: g.brand, parentToy: g.parentToy, partName: g.partName,
      description: g.parentToy || g.partName ? null : g.description,
      buyerCount: g.buyers.size,
      maxBudget: g.budgets.length ? Math.max(...g.budgets) : null,
      latestAt: g.latest || null,
    })).sort((a, b) => b.buyerCount - a.buyerCount || b.latestAt - a.latestAt).slice(0, 100);
    res.json({ data });
  } catch (err) {
    console.error('[stats.getWantedBoard]', err.message);
    res.status(500).json({ error: 'Failed to load the Wanted board' });
  }
}

/** POST /api/stats/search-click { searchLogId, listingId, position } */
async function logSearchClick(req, res) {
  try {
    const ref = db.collection('search_logs').doc(req.body.searchLogId);
    const snap = await ref.get();
    if (snap.exists && !snap.data().clicked) {
      await ref.update({ clicked: true, clickedListingId: req.body.listingId, clickPosition: Number(req.body.position) || null, clickedAt: FieldValue.serverTimestamp() });
    }
    res.status(204).send();
  } catch (err) {
    console.error('[stats.logSearchClick]', err.message);
    res.status(204).send(); // analytics must never break the UI
  }
}

/** POST /api/reports { listingId, reason, details } */
async function reportListing(req, res) {
  try {
    const { listingId, reason, details } = req.body;
    const listing = await db.collection('listings').doc(listingId).get();
    if (!listing.exists) return res.status(404).json({ error: 'Listing not found' });
    if (listing.data().sellerId === req.user.uid) return res.status(400).json({ error: 'You cannot report your own listing.' });

    const ref = db.collection('reports').doc(`${listingId}_${req.user.uid}`); // one report per user per listing
    if ((await ref.get()).exists) return res.status(409).json({ error: 'You have already reported this listing. Our team will review it.' });
    await ref.set({
      listingId, listingTitle: listing.data().title, sellerId: listing.data().sellerId,
      reporterId: req.user.uid, reason, details: details || '', status: 'open', createdAt: FieldValue.serverTimestamp(),
    });

    const admins = await db.collection('users').where('role', '==', 'admin').get();
    await Promise.all(admins.docs.map(a => notify(a.id, { type: 'report', title: 'New listing report', body: `${listing.data().title}: ${reason}`, link: '/admin/reports' })));
    res.status(201).json({ data: { id: ref.id } });
  } catch (err) {
    console.error('[stats.reportListing]', err.message);
    res.status(500).json({ error: 'Failed to submit report' });
  }
}

module.exports = { getImpact, getWantedBoard, logSearchClick, reportListing, AVG_KG };
