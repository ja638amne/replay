const { db, auth, snapToArr } = require('../lib/firebase');
const { FieldValue, Timestamp } = require('firebase-admin/firestore');
const { toMillis, round2, normalize } = require('../lib/util');
const { notify }              = require('../services/notificationService');
const { logAdminAction }      = require('../lib/audit');

const SOLD_STATUSES = ['paid', 'shipped', 'completed'];
const DAY = 86400000;
const STALLED_AFTER_DAYS = 3; // a paid order not shipped after this many days needs attention

/** Looks up email + display name for many uids (Auth allows 100 identifiers per call). */
async function lookupUsers(uids) {
  const unique = [...new Set(uids.filter(Boolean))];
  const out = {};
  for (let i = 0; i < unique.length; i += 100) {
    const { users } = await auth.getUsers(unique.slice(i, i + 100).map(uid => ({ uid })));
    users.forEach(u => { out[u.uid] = { email: u.email || '', name: u.displayName || '' }; });
  }
  return out;
}

// ─────────────────────────── Overview ───────────────────────────

async function getAnalytics(req, res) {
  try {
    const weekAgo = Timestamp.fromMillis(Date.now() - 7 * DAY);
    const [listingsSnap, ordersSnap, usersResult, activeSnap, soldSnap, newListingsSnap, openReportsSnap, alertsSnap] = await Promise.all([
      db.collection('listings').count().get(),
      db.collection('orders').get(),
      auth.listUsers(1000),
      db.collection('listings').where('status', '==', 'active').count().get(),
      db.collection('listings').where('status', '==', 'sold').count().get(),
      db.collection('listings').where('createdAt', '>=', weekAgo).count().get(),
      db.collection('reports').where('status', '==', 'open').count().get(),
      db.collection('wtb_alerts').where('isActive', '==', true).count().get(),
    ]);

    const orders  = ordersSnap.docs.map(d => d.data());
    const sold    = orders.filter(o => SOLD_STATUSES.includes(o.status));
    const revenue = sold.reduce((sum, o) => sum + Number(o.amount || 0), 0);
    const toShip  = orders.filter(o => o.status === 'paid');
    const stalled = toShip.filter(o => Date.now() - toMillis(o.createdAt) > STALLED_AFTER_DAYS * DAY);
    const newUsers7d = usersResult.users.filter(u => Date.now() - Date.parse(u.metadata.creationTime) <= 7 * DAY).length;
    const revenue7d  = round2(sold.filter(o => Date.now() - toMillis(o.createdAt) <= 7 * DAY).reduce((s, o) => s + Number(o.amount || 0), 0));

    // Monthly sales for the last 6 calendar months (including the current one).
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: d.toLocaleString('en-MY', { month: 'short', year: 'numeric' }), revenue: 0, orders: 0 };
    });
    const byKey = Object.fromEntries(months.map(m => [m.key, m]));
    sold.forEach(o => {
      const t = toMillis(o.createdAt); if (!t) return;
      const d = new Date(t);
      const m = byKey[`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`];
      if (m) { m.revenue = round2(m.revenue + Number(o.amount || 0)); m.orders += 1; }
    });

    // Top brands by units sold.
    const brands = {};
    sold.forEach(o => {
      const b = o.brand || 'Other';
      brands[b] ||= { brand: b, units: 0, revenue: 0 };
      brands[b].units += 1; brands[b].revenue = round2(brands[b].revenue + Number(o.amount || 0));
    });
    const topBrands = Object.values(brands).sort((a, b) => b.units - a.units || b.revenue - a.revenue).slice(0, 6);

    res.json({
      totalUsers:    usersResult.users.length,
      bannedUsers:   usersResult.users.filter(u => u.disabled).length,
      totalListings: listingsSnap.data().count,
      activeListings: activeSnap.data().count,
      soldListings:   soldSnap.data().count,
      totalOrders:   orders.length,
      paidOrders:    sold.length,
      totalRevenue:  round2(revenue),
      monthlySales:  months.map(({ key, ...m }) => m),
      topBrands,
      // "needs attention" + this week
      openReports:   openReportsSnap.data().count,
      ordersToShip:  toShip.length,
      stalledOrders: stalled.length,
      activeAlerts:  alertsSnap.data().count,
      newUsers7d, newListings7d: newListingsSnap.data().count, revenue7d,
      stalledAfterDays: STALLED_AFTER_DAYS,
    });
  } catch (err) {
    console.error('[adminController.getAnalytics]', err.message);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
}

// ─────────────────────────── Users ───────────────────────────

async function getUsers(req, res) {
  try {
    const [authResult, profilesSnap] = await Promise.all([
      auth.listUsers(1000),
      db.collection('users').get(),
    ]);

    const profiles = {};
    profilesSnap.docs.forEach(d => { profiles[d.id] = d.data(); });

    const users = authResult.users.map(u => ({
      uid:         u.uid,
      email:       u.email,
      displayName: profiles[u.uid]?.displayName || u.displayName || '',
      username:    profiles[u.uid]?.username    || '',
      role:        profiles[u.uid]?.role        || 'buyer',
      verified:    profiles[u.uid]?.verified    || false,
      banReason:   profiles[u.uid]?.banReason   || null,
      disabled:    u.disabled,
      isAdmin:     u.customClaims?.admin         || false,
      createdAt:   u.metadata.creationTime,
      lastSignIn:  u.metadata.lastSignInTime || null,
    }));

    res.json({ data: users });
  } catch (err) {
    console.error('[adminController.getUsers]', err.message);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
}

/** GET /api/admin/users/:uid — everything an admin needs to judge one account. */
async function getUserDetail(req, res) {
  try {
    const uid = req.params.uid;
    let authUser;
    try { authUser = await auth.getUser(uid); } catch { return res.status(404).json({ error: 'User not found' }); }

    const [profileDoc, listingsSnap, salesSnap, purchasesSnap, reportsSnap, auditSnap] = await Promise.all([
      db.collection('users').doc(uid).get(),
      db.collection('listings').where('sellerId', '==', uid).get(),
      db.collection('orders').where('sellerId', '==', uid).get(),
      db.collection('orders').where('buyerId', '==', uid).get(),
      db.collection('reports').get(),
      db.collection('admin_audit').where('targetId', '==', uid).get(),
    ]);
    const p = profileDoc.exists ? profileDoc.data() : {};
    const listings = snapToArr(listingsSnap);
    const listingIds = new Set(listings.map(l => l.id));
    const sales = snapToArr(salesSnap).filter(o => SOLD_STATUSES.includes(o.status));
    const purchases = snapToArr(purchasesSnap).filter(o => SOLD_STATUSES.includes(o.status));
    const reports = snapToArr(reportsSnap).filter(r => listingIds.has(r.listingId));
    const count = (s) => listings.filter(l => l.status === s).length;

    res.json({ data: {
      uid, email: authUser.email, displayName: p.displayName || authUser.displayName || '', username: p.username || '',
      role: p.role || 'buyer', verified: !!p.verified, disabled: authUser.disabled, isAdmin: !!authUser.customClaims?.admin,
      banReason: p.banReason || null, location: p.location || '', bio: p.bio || '',
      createdAt: authUser.metadata.creationTime, lastSignIn: authUser.metadata.lastSignInTime || null,
      rating: p.ratingCount ? { avg: round2(p.ratingSum / p.ratingCount), count: p.ratingCount } : null,
      listings: { total: listings.length, active: count('active'), sold: count('sold'), removed: count('removed') },
      sales: { count: sales.length, revenue: round2(sales.reduce((s, o) => s + Number(o.amount || 0), 0)) },
      purchases: { count: purchases.length, spent: round2(purchases.reduce((s, o) => s + Number(o.amount || 0), 0)) },
      reports: { total: reports.length, open: reports.filter(r => r.status === 'open').length },
      recentListings: listings.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)).slice(0, 5)
        .map(l => ({ id: l.id, title: l.title, price: l.price, status: l.status })),
      history: snapToArr(auditSnap).sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)).slice(0, 10)
        .map(a => ({ action: a.action, summary: a.summary, reason: a.reason, adminEmail: a.adminEmail, createdAt: a.createdAt })),
    } });
  } catch (err) {
    console.error('[adminController.getUserDetail]', err.message);
    res.status(500).json({ error: 'Failed to load user' });
  }
}

async function toggleVerify(req, res) {
  try {
    const profileRef = db.collection('users').doc(req.params.uid);
    const doc        = await profileRef.get();
    if (!doc.exists) return res.status(404).json({ error: 'User not found' });
    const next = !doc.data().verified;

    await profileRef.set({ verified: next }, { merge: true });
    await logAdminAction(req, { action: next ? 'user.verify' : 'user.unverify', targetType: 'user', targetId: req.params.uid,
      summary: `${next ? 'Verified' : 'Removed verification from'} ${doc.data().displayName || doc.data().username || 'user'}` });
    if (next) await notify(req.params.uid, { type: 'system', title: 'Your account is now verified', body: 'A verified badge now shows on your shop and listings.', link: '/profile' });
    res.json({ verified: next });
  } catch (err) {
    console.error('[adminController.toggleVerify]', err.message);
    res.status(500).json({ error: 'Failed to update verification' });
  }
}

/** PATCH /api/admin/users/:uid/ban { reason } — a reason is required when banning, optional when lifting a ban. */
async function toggleBan(req, res) {
  try {
    if (req.params.uid === req.user.uid) return res.status(400).json({ error: 'You cannot ban your own account.' });
    const user = await auth.getUser(req.params.uid);
    if (user.customClaims?.admin) return res.status(400).json({ error: 'Administrator accounts cannot be banned.' });
    const banning = !user.disabled;
    const reason = (req.body.reason || '').trim();
    if (banning && reason.length < 3) return res.status(400).json({ error: 'Please give a reason for the ban.' });

    await auth.updateUser(req.params.uid, { disabled: banning });
    if (banning) await auth.revokeRefreshTokens(req.params.uid); // sign the user out everywhere
    await db.collection('users').doc(req.params.uid).set(banning
      ? { banned: true, banReason: reason, bannedAt: FieldValue.serverTimestamp() }
      : { banned: false, banReason: FieldValue.delete(), bannedAt: FieldValue.delete() }, { merge: true });
    await logAdminAction(req, { action: banning ? 'user.ban' : 'user.unban', targetType: 'user', targetId: req.params.uid,
      summary: `${banning ? 'Banned' : 'Lifted the ban on'} ${user.email}`, reason: reason || null });
    res.json({ disabled: banning });
  } catch (err) {
    console.error('[adminController.toggleBan]', err.message);
    res.status(500).json({ error: 'Failed to update user status' });
  }
}

/** PATCH /api/admin/users/:uid/role { role: 'buyer' | 'seller' } */
async function setRole(req, res) {
  try {
    const { role } = req.body;
    const user = await auth.getUser(req.params.uid).catch(() => null);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.customClaims?.admin) return res.status(400).json({ error: 'Administrator roles are managed separately.' });
    const ref = db.collection('users').doc(req.params.uid);
    const doc = await ref.get();
    const current = doc.exists ? (doc.data().role || 'buyer') : 'buyer';
    if (current === role) return res.json({ role });

    await ref.set({ role }, { merge: true });
    await logAdminAction(req, { action: 'user.role', targetType: 'user', targetId: req.params.uid,
      summary: `Changed ${user.email} from ${current} to ${role}`, meta: { from: current, to: role } });
    await notify(req.params.uid, role === 'seller'
      ? { type: 'system', title: 'You can now sell on Re:Play', body: 'Your account was upgraded to a seller account. List your first item from the Sell page.', link: '/sell' }
      : { type: 'system', title: 'Your account is now a buyer account', body: 'Selling tools are no longer available on this account. Contact support if you think this is a mistake.', link: '/help' });
    res.json({ role });
  } catch (err) {
    console.error('[adminController.setRole]', err.message);
    res.status(500).json({ error: 'Failed to change role' });
  }
}

// ─────────────────────────── Listings ───────────────────────────

async function getAllListings(req, res) {
  try {
    const { status } = req.query;
    // Filter + sort in JS: a where()+orderBy() query would need a composite index.
    const snap = status
      ? await db.collection('listings').where('status', '==', status).get()
      : await db.collection('listings').get();
    const data = snapToArr(snap).sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)).slice(0, 500)
      .map(({ reservedBy, reservedCheckoutId, ...l }) => l);
    res.json({ data });
  } catch (err) {
    console.error('[adminController.getAllListings]', err.message);
    res.status(500).json({ error: 'Failed to fetch listings' });
  }
}

/** PATCH /api/admin/listings/:id/remove { reason } — hides a listing; the seller is told why. */
async function removeListing(req, res) {
  try {
    const reason = (req.body.reason || '').trim();
    if (reason.length < 3) return res.status(400).json({ error: 'Please give a reason for removing this listing.' });
    const ref = db.collection('listings').doc(req.params.id);
    const doc = await ref.get();
    if (!doc.exists) return res.status(404).json({ error: 'Listing not found' });
    if (doc.data().status === 'sold') return res.status(400).json({ error: 'Sold listings cannot be removed.' });
    if (doc.data().status === 'removed') return res.status(400).json({ error: 'This listing is already removed.' });

    await ref.update({ status: 'removed', removedByAdmin: true, removalReason: reason, removedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
    await notify(doc.data().sellerId, {
      type: 'system', title: 'Your listing was removed',
      body: `“${doc.data().title}” was removed by the Re:Play team. Reason: ${reason}`, link: '/dashboard',
    });
    await logAdminAction(req, { action: 'listing.remove', targetType: 'listing', targetId: req.params.id, summary: `Removed “${doc.data().title}”`, reason });
    res.json({ data: { id: req.params.id, status: 'removed', removalReason: reason } });
  } catch (err) {
    console.error('[adminController.removeListing]', err.message);
    res.status(500).json({ error: 'Failed to remove listing' });
  }
}

/** PATCH /api/admin/listings/:id/restore — undoes an admin removal (seller removals stay removed). */
async function restoreListing(req, res) {
  try {
    const ref = db.collection('listings').doc(req.params.id);
    const doc = await ref.get();
    if (!doc.exists) return res.status(404).json({ error: 'Listing not found' });
    const l = doc.data();
    if (l.status !== 'removed' || !l.removedByAdmin) return res.status(400).json({ error: 'Only listings removed by an admin can be restored.' });

    await ref.update({ status: 'active', removedByAdmin: FieldValue.delete(), removalReason: FieldValue.delete(), removedAt: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() });
    await notify(l.sellerId, { type: 'system', title: 'Your listing is back online', body: `“${l.title}” was reviewed again and restored to the marketplace.`, link: `/listings/${req.params.id}` });
    await logAdminAction(req, { action: 'listing.restore', targetType: 'listing', targetId: req.params.id, summary: `Restored “${l.title}”` });
    res.json({ data: { id: req.params.id, status: 'active' } });
  } catch (err) {
    console.error('[adminController.restoreListing]', err.message);
    res.status(500).json({ error: 'Failed to restore listing' });
  }
}

// ─────────────────────────── Orders ───────────────────────────

async function getAllOrders(req, res) {
  try {
    const snap = await db.collection('orders').orderBy('createdAt', 'desc').limit(500).get();
    const orders = snapToArr(snap);
    const people = await lookupUsers(orders.flatMap(o => [o.buyerId, o.sellerId]));
    const data = orders.map(o => ({
      ...o,
      buyerEmail: people[o.buyerId]?.email || '', buyerName: people[o.buyerId]?.name || '',
      sellerEmail: people[o.sellerId]?.email || '',
      stalled: o.status === 'paid' && Date.now() - toMillis(o.createdAt) > STALLED_AFTER_DAYS * DAY,
    }));
    res.json({ data, stalledAfterDays: STALLED_AFTER_DAYS });
  } catch (err) {
    console.error('[adminController.getAllOrders]', err.message);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
}

// ─────────────────────────── Vouchers ───────────────────────────

async function getVouchers(req, res) {
  try {
    const snap = await db.collection('vouchers').orderBy('createdAt', 'desc').get();
    res.json({ data: snapToArr(snap) });
  } catch (err) {
    console.error('[adminController.getVouchers]', err.message);
    res.status(500).json({ error: 'Failed to fetch vouchers' });
  }
}

async function createVoucher(req, res) {
  try {
    const { code, discount_type, discount_value, min_purchase, max_uses, expires_at } = req.body;
    if (discount_type === 'percent' && Number(discount_value) > 100) return res.status(400).json({ error: 'A percentage discount cannot be more than 100%.' });
    if (expires_at && Date.parse(expires_at) < Date.now()) return res.status(400).json({ error: 'The expiry date is already in the past.' });

    // Prevent duplicate codes
    const existing = await db.collection('vouchers').where('code', '==', code.toUpperCase()).limit(1).get();
    if (!existing.empty) return res.status(400).json({ error: 'Voucher code already exists' });

    const payload = {
      code:          code.toUpperCase(),
      discountType:  discount_type,
      discountValue: Number(discount_value),
      minPurchase:   Number(min_purchase || 0),
      maxUses:       max_uses ? Number(max_uses) : null,
      currentUses:   0,
      isActive:      true,
      expiresAt:     expires_at ? new Date(expires_at) : null,
      createdAt:     FieldValue.serverTimestamp(),
    };

    const ref  = await db.collection('vouchers').add(payload);
    const snap = await ref.get();
    await logAdminAction(req, { action: 'voucher.create', targetType: 'voucher', targetId: ref.id,
      summary: `Created voucher ${payload.code} (${discount_type === 'percent' ? `${payload.discountValue}%` : `RM ${payload.discountValue}`} off)` });
    res.status(201).json({ data: { id: snap.id, ...snap.data() } });
  } catch (err) {
    console.error('[adminController.createVoucher]', err.message);
    res.status(500).json({ error: 'Failed to create voucher' });
  }
}

async function toggleVoucher(req, res) {
  try {
    const ref = db.collection('vouchers').doc(req.params.id);
    const doc = await ref.get();
    if (!doc.exists) return res.status(404).json({ error: 'Voucher not found' });

    const next = !doc.data().isActive;
    await ref.update({ isActive: next });
    await logAdminAction(req, { action: next ? 'voucher.enable' : 'voucher.disable', targetType: 'voucher', targetId: req.params.id,
      summary: `${next ? 'Enabled' : 'Disabled'} voucher ${doc.data().code}` });
    res.json({ isActive: next });
  } catch (err) {
    console.error('[adminController.toggleVoucher]', err.message);
    res.status(500).json({ error: 'Failed to toggle voucher' });
  }
}

async function deleteVoucher(req, res) {
  try {
    const ref = db.collection('vouchers').doc(req.params.id);
    const doc = await ref.get();
    if (!doc.exists) return res.status(404).json({ error: 'Voucher not found' });
    await ref.delete();
    await logAdminAction(req, { action: 'voucher.delete', targetType: 'voucher', targetId: req.params.id, summary: `Deleted voucher ${doc.data().code}` });
    res.status(204).send();
  } catch (err) {
    console.error('[adminController.deleteVoucher]', err.message);
    res.status(500).json({ error: 'Failed to delete voucher' });
  }
}

// ─────────────────────────── Search analytics ───────────────────────────

/**
 * GET /api/admin/search-analytics?days=30
 * Metrics for evaluating search performance (FYP Objective iii).
 */
async function getSearchAnalytics(req, res) {
  try {
    const days  = Math.min(365, Math.max(1, parseInt(req.query.days, 10) || 30));
    const since = Date.now() - days * 86400000;
    const snap  = await db.collection('search_logs').get();
    const logs  = snapToArr(snap).filter(l => toMillis(l.createdAt) >= since);
    const queries = logs.filter(l => l.query);

    const total    = logs.length;
    const withHits = logs.filter(l => l.resultCount > 0).length;
    const clicked  = logs.filter(l => l.clicked).length;
    const positions = logs.filter(l => l.clicked && l.clickPosition != null).map(l => l.clickPosition + 1);

    const agg = (rows) => {
      const m = {};
      rows.forEach(l => { const k = normalize(l.query); if (!k) return; m[k] ||= { query: k, count: 0, avgResults: 0 }; m[k].count++; m[k].avgResults += l.resultCount; });
      return Object.values(m).map(r => ({ ...r, avgResults: Math.round((r.avgResults / r.count) * 10) / 10 })).sort((a, b) => b.count - a.count);
    };

    res.json({
      days,
      totalSearches: total,
      keywordSearches: queries.length,
      successRate:   total ? Math.round((withHits / total) * 1000) / 10 : null,   // % of searches returning >= 1 result
      clickThroughRate: total ? Math.round((clicked / total) * 1000) / 10 : null, // % of searches where a result was opened
      avgResults:    total ? Math.round((logs.reduce((s, l) => s + l.resultCount, 0) / total) * 10) / 10 : null,
      meanClickPosition: positions.length ? Math.round((positions.reduce((a, b) => a + b, 0) / positions.length) * 10) / 10 : null,
      topQueries:    agg(queries).slice(0, 10),
      zeroResultQueries: agg(queries.filter(l => l.resultCount === 0)).slice(0, 10),
    });
  } catch (err) {
    console.error('[adminController.getSearchAnalytics]', err.message);
    res.status(500).json({ error: 'Failed to load search analytics' });
  }
}

// ─────────────────────────── Reports ───────────────────────────

async function getReports(req, res) {
  try {
    const snap = await db.collection('reports').get();
    res.json({ data: snapToArr(snap).sort((a, b) => (a.status === 'open' ? -1 : 1) - (b.status === 'open' ? -1 : 1) || toMillis(b.createdAt) - toMillis(a.createdAt)) });
  } catch (err) {
    console.error('[adminController.getReports]', err.message);
    res.status(500).json({ error: 'Failed to load reports' });
  }
}

/** PATCH /api/admin/reports/:id { action: 'dismiss' | 'remove_listing', note? } */
async function resolveReport(req, res) {
  try {
    const ref = db.collection('reports').doc(req.params.id);
    const doc = await ref.get();
    if (!doc.exists) return res.status(404).json({ error: 'Report not found' });
    if (doc.data().status !== 'open') return res.status(400).json({ error: 'This report has already been handled.' });
    const { action } = req.body;
    const note = (req.body.note || '').trim() || null;
    const r = doc.data();
    if (action === 'remove_listing') {
      const lRef = db.collection('listings').doc(r.listingId);
      const l = await lRef.get();
      if (l.exists && l.data().status === 'active') {
        const reason = note || `Reported: ${r.reason}`;
        await lRef.update({ status: 'removed', removedByAdmin: true, removalReason: reason, removedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
        await notify(l.data().sellerId, { type: 'system', title: 'Your listing was removed', body: `“${l.data().title}” was removed after a review by the Re:Play team. Reason: ${reason}`, link: '/dashboard' });
      }
    }
    const status = action === 'remove_listing' ? 'actioned' : 'dismissed';
    await ref.update({ status, resolutionNote: note, resolvedBy: req.user.uid, resolvedAt: FieldValue.serverTimestamp() });
    await logAdminAction(req, { action: action === 'remove_listing' ? 'report.action' : 'report.dismiss', targetType: 'report', targetId: req.params.id,
      summary: `${action === 'remove_listing' ? 'Removed the listing for' : 'Dismissed'} report on “${r.listingTitle}” (${r.reason})`, reason: note });
    res.json({ data: { id: ref.id, status } });
  } catch (err) {
    console.error('[adminController.resolveReport]', err.message);
    res.status(500).json({ error: 'Failed to update report' });
  }
}

// ─────────────────────────── Activity log ───────────────────────────

/** GET /api/admin/audit?limit=200 — most recent admin actions first. */
async function getAudit(req, res) {
  try {
    const limit = Math.min(500, Math.max(1, parseInt(req.query.limit, 10) || 200));
    const snap = await db.collection('admin_audit').orderBy('createdAt', 'desc').limit(limit).get();
    res.json({ data: snapToArr(snap) });
  } catch (err) {
    console.error('[adminController.getAudit]', err.message);
    res.status(500).json({ error: 'Failed to load the activity log' });
  }
}

module.exports = {
  getAnalytics, getUsers, getUserDetail, toggleVerify, toggleBan, setRole,
  getAllListings, removeListing, restoreListing, getAllOrders,
  getVouchers, createVoucher, toggleVoucher, deleteVoucher,
  getSearchAnalytics, getReports, resolveReport, getAudit,
};
