/**
 * End-to-end API test for Re:Play (run against the local backend on :4000).
 *
 *   node src/scripts/e2eTest.js
 *
 * - Signs in as the seeded test accounts (buyer / seller) and a temporary admin, through Firebase Auth REST,
 *   exactly like the website does, then exercises every feature through the real HTTP API.
 * - Works on a database that already has data (compares before/after instead of assuming empty).
 * - Uses a temporary throwaway account for ban / role-change tests.
 * - Cleans up EVERYTHING it created at the end (listings, orders, offers, chats, vouchers,
 *   notifications, audit entries, rating changes, the temporary account), even if a test fails.
 * Prints PASS/FAIL lines only (no tokens or secrets). Exit code 0 = all passed.
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { db, auth } = require('../lib/firebase');
const { FieldValue } = require('firebase-admin/firestore');

const API = process.env.E2E_API_URL || 'http://localhost:4000';
const frontendEnv = fs.readFileSync(path.resolve(__dirname, '../../../frontend/.env'), 'utf8');
const KEY = (frontendEnv.match(/^VITE_FIREBASE_API_KEY=(.*)$/m) || [])[1]?.trim().replace(/^"|"$/g, '');
const ACCOUNTS = { buyer: ['buyer@replay.test', process.env.TEST_BUYER_PASSWORD], seller: ['seller@replay.test', process.env.TEST_SELLER_PASSWORD] };

let pass = 0, fail = 0;
const results = [];
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; results.push({ name, ok: !!cond }); console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${!cond && extra ? '  -> ' + extra : ''}`); };
const section = (t) => console.log(`\n== ${t} ==`);

async function login(email, password) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const j = await r.json(); if (!j.idToken) throw new Error(`login failed for ${email}: ${j.error?.message}`);
  return { token: j.idToken, uid: j.localId };
}
async function call(token, method, url, body) {
  const r = await fetch(API + url, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let j = {}; try { j = text ? JSON.parse(text) : {}; } catch { j = { raw: text }; }
  return { status: r.status, ...j };
}

// everything created, for cleanup
const created = { listings: [], offers: [], conversations: [], reports: [], wtb: [], voucherCodes: [], tempUid: null, tempAdminUid: null, reviews: [] };
const START = Date.now();
const ids = {};

/** A throwaway admin with a random password, so the real admin password is never needed here. */
async function createTempAdmin() {
  const email = `e2e-admin-${crypto.randomBytes(4).toString('hex')}@replay.test`;
  const password = `Tmp!${crypto.randomBytes(18).toString('base64url')}`;
  const user = await auth.createUser({ email, password, displayName: 'E2E Admin' });
  created.tempAdminUid = user.uid;
  await auth.setCustomUserClaims(user.uid, { admin: true });
  await db.collection('users').doc(user.uid).set({ uid: user.uid, email, username: `e2e_${user.uid.slice(0, 6)}`, displayName: 'E2E Admin', role: 'admin', verified: false, banned: false, createdAt: new Date() });
  return login(email, password);
}

async function run() {
  const seller = await login(...ACCOUNTS.seller);
  const buyer  = await login(...ACCOUNTS.buyer);
  const admin  = await createTempAdmin();
  ids.seller = seller.uid; ids.buyer = buyer.uid; ids.admin = admin.uid;
  const S = seller.token, B = buyer.token, A = admin.token;

  section('Access control');
  ok('no login -> 401 on protected route', (await call(null, 'GET', '/api/me/summary')).status === 401);
  ok('buyer cannot use admin API (403)', (await call(B, 'GET', '/api/admin/analytics')).status === 403);
  ok('seller cannot use admin API (403)', (await call(S, 'GET', '/api/admin/users')).status === 403);

  section('Listings');
  const before = {
    impact: (await call(null, 'GET', '/api/stats/impact')).platform?.itemsRehomed ?? 0,
    sellerProfile: (await call(S, 'GET', '/api/profile/me')).data,
  };
  const L1 = await call(S, 'POST', '/api/listings', {
    title: "E2E Optimus Prime's left arm (G1)", description: 'Original left arm piece, good condition, no cracks or loose joints.',
    listing_type: 'spare_part', brand: 'Transformer', series: 'G1', parent_toy: 'Optimus Prime', part_name: 'Left arm',
    price: 45, is_negotiable: true, condition: 'good', location: 'Sibu, Sarawak', image_urls: [],
  });
  ok('seller creates listing', L1.status === 201, L1.error);
  const L = L1.data?.id; if (L) created.listings.push(L);
  ok('apostrophe stored exactly as typed', L1.data?.title === "E2E Optimus Prime's left arm (G1)", L1.data?.title);
  ok('negative price rejected by validation', (await call(S, 'POST', '/api/listings', { ...L1.data, title: 'E2E bad', listing_type: 'spare_part', price: -5 })).status >= 400);
  const buyerCreate = await call(B, 'POST', '/api/listings', { title: 'E2E should fail', description: 'Buyers cannot list items on Re:Play at all.', listing_type: 'spare_part', brand: 'LEGO', parent_toy: 'Millennium Falcon', part_name: 'Radar dish', price: 10, is_negotiable: false, condition: 'good', location: 'Sibu', image_urls: [] });
  ok('buyer cannot create listings', buyerCreate.status === 403, String(buyerCreate.status));
  ok('listing detail includes seller rating', 'sellerRatingCount' in ((await call(B, 'GET', `/api/listings/${L}`)).data || {}));
  ok('missing listing -> 404 (not 500)', (await call(null, 'GET', '/api/listings/does-not-exist')).status === 404);

  section('Search');
  const s1 = await call(B, 'GET', '/api/listings?search=optimus%20prime%20arms');
  ok('search (plural) finds the listing', s1.data?.some(l => l.id === L), `total=${s1.total}`);
  ok('search returns a log id for analytics', !!s1.searchLogId);
  if (s1.searchLogId) await call(null, 'POST', '/api/stats/search-click', { searchLogId: s1.searchLogId, listingId: L, position: 0 });
  const s2 = await call(null, 'GET', '/api/listings?series=G1&brand=Transformer');
  ok('series + brand filter with facets', s2.data?.some(l => l.id === L) && s2.facets?.series?.includes('G1'));
  const s3 = await call(null, 'GET', '/api/listings?type=spare_part&maxPrice=50&sort=price_asc');
  ok('type + price filter + sort', s3.data?.every(l => l.listingType === 'spare_part' && Number(l.price) <= 50) && s3.data?.every((l, i, a) => !i || Number(a[i - 1].price) <= Number(l.price)));

  section('Want-to-Buy matching');
  const wtb = await call(B, 'POST', '/api/wtb', { listing_type: 'spare_part', brand: 'Transformer', parent_toy: 'Optimus Prime', part_name: 'limb', max_budget: 60 });
  ok('alert instantly matches (synonym limb ~ arm)', wtb.status === 201 && wtb.instantMatches >= 1, `matches=${wtb.instantMatches} ${wtb.error || ''}`);
  if (wtb.data?.id) created.wtb.push(wtb.data.id);
  const wtbRight = await call(B, 'POST', '/api/wtb', { listing_type: 'spare_part', brand: 'Transformer', parent_toy: 'Optimus Prime', part_name: 'right arm', max_budget: 60 });
  if (wtbRight.data?.id) created.wtb.push(wtbRight.data.id);
  const rightMatched = (await db.collection('matches').where('listingId', '==', L).get()).docs.some(d => d.data().wtbAlertId === wtbRight.data?.id);
  ok('"right arm" alert does NOT match a "left arm" listing', wtbRight.status === 201 && !rightMatched);
  ok('Wanted board shows demand', (await call(null, 'GET', '/api/stats/wanted')).data?.length >= 1);

  section('Wishlist, cart, roles when buying');
  ok('buyer adds to wishlist', (await call(B, 'POST', `/api/me/wishlist/${L}`)).wishlistIds?.includes(L));
  ok('buyer adds to cart', (await call(B, 'POST', `/api/me/cart/${L}`)).cartIds?.includes(L));
  ok('seller cannot cart own listing', (await call(S, 'POST', `/api/me/cart/${L}`)).status === 400);
  const other = (await call(null, 'GET', '/api/listings?limit=50')).data?.find(l => l.sellerId !== ids.seller && l.status === 'active');
  if (other) {
    const sc = await call(S, 'POST', `/api/me/cart/${other.id}`);
    ok("seller CAN add another seller's item to cart (sellers can buy)", sc.cartIds?.includes(other.id), sc.error);
    await call(S, 'DELETE', `/api/me/cart/${other.id}`);
  }
  const sum = await call(B, 'GET', '/api/me/summary');
  ok('summary returns cart + wishlist + notifications', sum.cartIds?.length >= 1 && sum.wishlistIds?.length >= 1 && typeof sum.unreadNotifications === 'number');

  section('Offers');
  ok('offer above price rejected', (await call(B, 'POST', '/api/offers', { listingId: L, offerAmount: 50 })).status === 400);
  ok('seller cannot offer on own listing', (await call(S, 'POST', '/api/offers', { listingId: L, offerAmount: 30 })).status === 400);
  const offer = await call(B, 'POST', '/api/offers', { listingId: L, offerAmount: 30 });
  ok('buyer makes offer', offer.status === 201, offer.error);
  if (offer.data?.id) created.offers.push(offer.data.id);
  ok('seller counters', (await call(S, 'PATCH', `/api/offers/${offer.data?.id}`, { status: 'countered', counterAmount: 38 })).data?.status === 'countered');
  const accept = await call(B, 'PATCH', `/api/offers/${offer.data?.id}/buyer`, { action: 'accept' });
  ok('buyer accepts counter at RM 38', accept.data?.status === 'accepted' && accept.data?.agreedPrice === 38);
  const counterNote = (await db.collection('notifications').where('userId', '==', ids.buyer).get()).docs.map(d => d.data()).find(n => toMs(n.createdAt) >= START && n.type === 'offer');
  ok('buyer-side offer notification opens the Buying view', counterNote?.link?.includes('view=buying'), counterNote?.link);

  section('Vouchers + checkout');
  const code = `E2E${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  ok('voucher over 100% rejected', (await call(A, 'POST', '/api/admin/vouchers', { code: `${code}X`, discount_type: 'percent', discount_value: 150 })).status === 400);
  const v = await call(A, 'POST', '/api/admin/vouchers', { code, discount_type: 'percent', discount_value: 10 });
  ok('admin creates voucher', v.status === 201, v.error);
  created.voucherCodes.push(code);
  const quote = await call(B, 'POST', '/api/checkout/quote', { listingIds: [L], voucherCode: code });
  ok('quote = offer price - 10% (38 - 3.80 = 34.20)', quote.total === 34.2, `total=${quote.total} ${quote.error || ''}`);
  const co = await call(B, 'POST', '/api/checkout/session', { listingIds: [L], voucherCode: code });
  ok('demonstration payment completes the checkout', co.status === 201 && co.completed === true, JSON.stringify(co).slice(0, 140));
  ids.paymentMode = 'demo';
  const summary = await call(B, 'GET', `/api/checkout/${co.checkoutId}`);
  // note: call() merges the JSON body over the HTTP status, so "status" here is the checkout status
  ok('success page summary: items + total paid', summary.status === 'paid' && summary.total === 34.2 && summary.items?.length === 1, JSON.stringify(summary).slice(0, 140));
  ok('another buyer cannot read this checkout', (await call(S, 'GET', `/api/checkout/${co.checkoutId}`)).status === 404);
  {
    ok('cannot buy a sold item twice', (await call(B, 'POST', '/api/checkout/session', { listingIds: [L] })).status === 409);
    ok('voucher cannot be reused', (await call(B, 'POST', '/api/checkout/quote', { listingIds: [L], voucherCode: code })).status >= 400);
    ok('voucher usage counted', (await call(A, 'GET', '/api/admin/vouchers')).data?.find(x => x.code === code)?.currentUses === 1);
    ok('cart cleared after purchase', !(await call(B, 'GET', '/api/me/summary')).cartIds?.includes(L));

    section('Orders + reviews');
    const O = (await call(B, 'GET', '/api/checkout/orders')).data?.find(o => o.listingId === L);
    ok('order created: paid, RM 34.20', O?.status === 'paid' && O?.amount === 34.2, `${O?.status} ${O?.amount}`);
    ok('cannot review before receiving', (await call(B, 'POST', `/api/orders/${O?.id}/review`, { rating: 5 })).status === 400);
    ok('buyer cannot mark own purchase shipped', (await call(B, 'PATCH', `/api/orders/${O?.id}/ship`, { courier: 'Pos Laju', trackingNumber: 'ER987654321MY' })).status === 404);
    ok('seller marks shipped', (await call(S, 'PATCH', `/api/orders/${O?.id}/ship`, { courier: 'Pos Laju', trackingNumber: 'ER123456789MY' })).data?.status === 'shipped');
    ok('buyer confirms received', (await call(B, 'PATCH', `/api/orders/${O?.id}/receive`)).data?.status === 'completed');
    const review = await call(B, 'POST', `/api/orders/${O?.id}/review`, { rating: 4, comment: "E2E: arm fits perfectly, seller's packaging was great." });
    ok('buyer reviews seller', review.status === 201, review.error);
    if (review.status === 201) created.reviews.push({ orderId: O.id, rating: 4 });
    ok('cannot review twice', (await call(B, 'POST', `/api/orders/${O?.id}/review`, { rating: 1 })).status === 409);
    const sp = (await call(S, 'GET', '/api/profile/me')).data;
    ok('seller rating count +1', sp?.ratingCount === (before.sellerProfile?.ratingCount || 0) + 1, `${before.sellerProfile?.ratingCount} -> ${sp?.ratingCount}`);
    ok('impact: one more item rehomed', (await call(null, 'GET', '/api/stats/impact')).platform?.itemsRehomed === before.impact + 1);
    const ship = (await db.collection('notifications').where('userId', '==', ids.buyer).get()).docs.map(d => d.data()).find(n => toMs(n.createdAt) >= START && /shipped/i.test(n.title));
    ok('"order shipped" notification opens the Buying view', ship?.link?.includes('view=buying'), ship?.link);
  }

  section('Chat');
  const L2r = await call(S, 'POST', '/api/listings', {
    title: 'E2E LEGO Star Wars minifigure lot', description: 'Ten assorted minifigures, complete with accessories and stands.',
    listing_type: 'whole_toy', toy_subtype: 'in_production', brand: 'LEGO', series: 'Star Wars', price: 120, is_negotiable: false,
    condition: 'like_new', location: 'Kuching', image_urls: [],
  });
  const L2 = L2r.data?.id; if (L2) created.listings.push(L2);
  ok('whole toy (in production) listing created', !!L2, L2r.error);
  const chat = await call(B, 'POST', '/api/conversations', { listingId: L2, body: 'Is this still available?' });
  ok('buyer starts chat', chat.status === 201, chat.error);
  if (chat.data?.id) created.conversations.push(chat.data.id);
  ok('seller cannot chat about own listing', (await call(S, 'POST', '/api/conversations', { listingId: L2, body: 'hi' })).status === 400);
  ok('seller sees unread message', (await call(S, 'GET', '/api/me/summary')).unreadMessages >= 1);
  await call(S, 'POST', `/api/conversations/${chat.data?.id}/messages`, { body: 'Yes, it is!' });
  ok('seller replies, thread has 2 messages', (await call(B, 'GET', `/api/conversations/${chat.data?.id}/messages`)).data?.length === 2);
  ok('non-participant cannot read the chat', (await call(A, 'GET', `/api/conversations/${chat.data?.id}/messages`)).status === 404);

  section('Reports + admin moderation');
  const rep = await call(B, 'POST', '/api/stats/reports', { listingId: L2, reason: 'Duplicate listing', details: 'E2E test report' });
  ok('buyer reports a listing', rep.status === 201, rep.error);
  if (rep.data?.id) created.reports.push(rep.data.id);
  ok('admin dismisses report with a note', (await call(A, 'PATCH', `/api/admin/reports/${rep.data?.id}`, { action: 'dismiss', note: 'E2E: not a duplicate' })).data?.status === 'dismissed');
  ok('a handled report cannot be handled again', (await call(A, 'PATCH', `/api/admin/reports/${rep.data?.id}`, { action: 'dismiss' })).status === 400);
  ok('removing a listing without a reason is rejected', (await call(A, 'PATCH', `/api/admin/listings/${L2}/remove`, {})).status >= 400);
  const rm = await call(A, 'PATCH', `/api/admin/listings/${L2}/remove`, { reason: 'E2E: misleading description' });
  ok('admin removes listing with a reason', rm.data?.status === 'removed', rm.error);
  ok('removed listing hidden from browse', !(await call(null, 'GET', '/api/listings?brand=LEGO&limit=100')).data?.some(l => l.id === L2));
  const removedNote = (await db.collection('notifications').where('userId', '==', ids.seller).get()).docs.map(d => d.data()).find(n => toMs(n.createdAt) >= START && /removed/i.test(n.title));
  ok('seller is told the removal reason', removedNote?.body?.includes('misleading description'));
  ok('admin restores the listing', (await call(A, 'PATCH', `/api/admin/listings/${L2}/restore`)).data?.status === 'active');
  ok('restoring an active listing is rejected', (await call(A, 'PATCH', `/api/admin/listings/${L2}/restore`)).status === 400);

  section('Admin: users');
  const tempEmail = `e2e-temp-${crypto.randomBytes(3).toString('hex')}@replay.test`;
  const tempPw = `Tmp!${crypto.randomBytes(9).toString('base64url')}`;
  const tempUser = await auth.createUser({ email: tempEmail, password: tempPw, displayName: 'E2E Temp' });
  created.tempUid = tempUser.uid;
  await db.collection('users').doc(tempUser.uid).set({ uid: tempUser.uid, email: tempEmail, username: `e2e_${tempUser.uid.slice(0, 6)}`, displayName: 'E2E Temp', role: 'buyer', verified: false, banned: false, createdAt: new Date() });
  const detail = await call(A, 'GET', `/api/admin/users/${ids.seller}`);
  ok('admin user detail (listings, sales, history)', detail.data?.listings?.total >= 1 && Array.isArray(detail.data?.history));
  ok('admin cannot ban own account', (await call(A, 'PATCH', `/api/admin/users/${ids.admin}/ban`, { reason: 'test' })).status === 400);
  ok('admin role cannot be changed here', (await call(A, 'PATCH', `/api/admin/users/${ids.admin}/role`, { role: 'buyer' })).status === 400);
  ok('invalid role rejected', (await call(A, 'PATCH', `/api/admin/users/${tempUser.uid}/role`, { role: 'admin' })).status >= 400);
  ok('admin upgrades buyer to seller', (await call(A, 'PATCH', `/api/admin/users/${tempUser.uid}/role`, { role: 'seller' })).role === 'seller');
  const temp = await login(tempEmail, tempPw);
  const tempListing = await call(temp.token, 'POST', '/api/listings', { title: 'E2E temp seller item', description: 'Listed by a user who was just upgraded to seller.', listing_type: 'spare_part', brand: 'LEGO', parent_toy: 'Millennium Falcon', part_name: 'Antenna', price: 5, is_negotiable: false, condition: 'good', location: 'Sibu', image_urls: [] });
  ok('upgraded user can now list items', tempListing.status === 201, tempListing.error);
  if (tempListing.data?.id) created.listings.push(tempListing.data.id);
  ok('ban without a reason rejected', (await call(A, 'PATCH', `/api/admin/users/${tempUser.uid}/ban`, {})).status === 400);
  ok('admin bans with a reason', (await call(A, 'PATCH', `/api/admin/users/${tempUser.uid}/ban`, { reason: 'E2E: spam' })).disabled === true);
  const bannedTry = await call(temp.token, 'GET', '/api/me/summary');
  ok('banned user is locked out immediately', bannedTry.status === 401 || bannedTry.status === 403, String(bannedTry.status));
  ok('admin lifts the ban', (await call(A, 'PATCH', `/api/admin/users/${tempUser.uid}/ban`, {})).disabled === false);

  section('Admin: overview, orders, audit');
  const an = await call(A, 'GET', '/api/admin/analytics');
  ok('analytics: totals, 6-month sales, attention counters', an.monthlySales?.length === 6 && Array.isArray(an.topBrands) && typeof an.openReports === 'number' && typeof an.stalledOrders === 'number' && typeof an.newUsers7d === 'number');
  const ao = await call(A, 'GET', '/api/admin/orders');
  ok('admin orders include buyer/seller emails + late flag', ao.data?.length >= 1 && 'buyerEmail' in ao.data[0] && 'stalled' in ao.data[0]);
  const sa = await call(A, 'GET', '/api/admin/search-analytics?days=30');
  ok('search analytics records searches + clicks', sa.totalSearches >= 1 && sa.clickThroughRate > 0, `searches=${sa.totalSearches} ctr=${sa.clickThroughRate}`);
  const audit = await call(A, 'GET', '/api/admin/audit?limit=100');
  const mine = (audit.data || []).filter(a => toMs(a.createdAt) >= START);
  const has = (act) => mine.some(a => a.action === act);
  ok('activity log recorded every admin action', ['voucher.create', 'report.dismiss', 'listing.remove', 'listing.restore', 'user.role', 'user.ban', 'user.unban'].every(has),
    `missing: ${['voucher.create', 'report.dismiss', 'listing.remove', 'listing.restore', 'user.role', 'user.ban', 'user.unban'].filter(a => !has(a)).join(', ')}`);
  ok('activity log stores the reason', mine.find(a => a.action === 'user.ban')?.reason === 'E2E: spam');
}

const toMs = (t) => (t?.toMillis ? t.toMillis() : t?._seconds ? t._seconds * 1000 : t ? Date.parse(t) : 0);

/** Removes everything this run created. Runs even if a test failed. */
async function cleanup() {
  const del = async (refs) => { for (let i = 0; i < refs.length; i += 400) { const b = db.batch(); refs.slice(i, i + 400).forEach(r => b.delete(r)); await b.commit(); } };
  const refs = [];
  const listings = created.listings;
  for (const id of listings) {
    refs.push(db.collection('listings').doc(id));
    for (const col of ['orders', 'offers', 'matches', 'reports']) (await db.collection(col).where('listingId', '==', id).get()).docs.forEach(d => refs.push(d.ref));
  }
  for (const id of created.offers) refs.push(db.collection('offers').doc(id));
  for (const id of created.wtb) {
    refs.push(db.collection('wtb_alerts').doc(id));
    (await db.collection('matches').where('wtbAlertId', '==', id).get()).docs.forEach(d => refs.push(d.ref));
  }
  for (const r of created.reviews) {
    refs.push(db.collection('reviews').doc(r.orderId));
    await db.collection('users').doc(ids.seller).update({ ratingSum: FieldValue.increment(-r.rating), ratingCount: FieldValue.increment(-1) }).catch(() => {});
  }
  for (const id of created.conversations) {
    (await db.collection('conversations').doc(id).collection('messages').get()).docs.forEach(d => refs.push(d.ref));
    refs.push(db.collection('conversations').doc(id));
  }
  for (const id of created.reports) refs.push(db.collection('reports').doc(id));
  for (const code of created.voucherCodes) {
    for (const d of (await db.collection('vouchers').where('code', '==', code).get()).docs) {
      refs.push(d.ref);
      (await db.collection('voucher_usages').where('voucherId', '==', d.id).get()).docs.forEach(u => refs.push(u.ref));
    }
  }
  if (ids.buyer && listings.length) {
    (await db.collection('checkouts').where('buyerId', '==', ids.buyer).get()).docs
      .filter(d => (d.data().listingIds || d.data().items?.map(i => i.listingId) || []).some(x => listings.includes(x))).forEach(d => refs.push(d.ref));
    await db.collection('wishlists').doc(ids.buyer).update({ listingIds: FieldValue.arrayRemove(...listings) }).catch(() => {});
    await db.collection('carts').doc(ids.buyer).update({ listingIds: FieldValue.arrayRemove(...listings) }).catch(() => {});
  }
  for (const uid of [ids.buyer, ids.seller, created.tempUid, created.tempAdminUid].filter(Boolean)) {
    (await db.collection('notifications').where('userId', '==', uid).get()).docs.filter(d => toMs(d.data().createdAt) >= START).forEach(d => refs.push(d.ref));
  }
  if (ids.admin) (await db.collection('admin_audit').where('adminUid', '==', ids.admin).get()).docs.filter(d => toMs(d.data().createdAt) >= START).forEach(d => refs.push(d.ref));
  (await db.collection('search_logs').get()).docs.filter(d => toMs(d.data().createdAt) >= START && /optimus prime arms|^$/i.test(d.data().query || '')).forEach(d => refs.push(d.ref));
  // the test report also notifies the real admins: remove only those test notifications
  (await db.collection('notifications').where('type', '==', 'report').get()).docs.filter(d => toMs(d.data().createdAt) >= START && /E2E/.test(d.data().body || '')).forEach(d => refs.push(d.ref));
  const unique = [...new Map(refs.map(r => [r.path, r])).values()];
  await del(unique);
  if (created.tempUid) { await auth.deleteUser(created.tempUid).catch(() => {}); await db.collection('users').doc(created.tempUid).delete().catch(() => {}); }
  if (created.tempAdminUid) { await auth.deleteUser(created.tempAdminUid); await db.collection('users').doc(created.tempAdminUid).delete(); }
  console.log(`\nCleanup: removed ${unique.length} test records${created.tempUid ? ' + the temporary account' : ''}.`);
}

(async () => {
  let crashed = null;
  try { await run(); } catch (e) { crashed = e; console.error('\nERROR during tests:', e.message); }
  try { await cleanup(); } catch (e) { console.error('Cleanup problem:', e.message); }
  console.log(`\n${pass} passed, ${fail} failed${ids.paymentMode ? ` (payment mode: ${ids.paymentMode})` : ''}`);
  process.exit(crashed ? 2 : fail ? 1 : 0);
})();
