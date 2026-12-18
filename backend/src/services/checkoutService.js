// Checkout lifecycle: reserve listings -> demonstration payment -> fulfil (orders, sold, voucher usage).
// Payments run in demonstration mode: the whole purchase flow works, but no real money is charged.
const { db } = require('../lib/firebase');
const { FieldValue, Timestamp } = require('firebase-admin/firestore');
const { round2 } = require('../lib/util');
const voucherService = require('./voucherService');
const notificationService = require('./notificationService');

const RESERVATION_MS = 30 * 60 * 1000; // items stay reserved for the buyer while a checkout is in progress

class CheckoutError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

/** Prices the requested listings for a buyer (accepted offers override list price). */
async function priceItems(buyerId, listingIds) {
  const ids = [...new Set(listingIds)];
  if (!ids.length) throw new CheckoutError(400, 'Your cart is empty.');
  if (ids.length > 10) throw new CheckoutError(400, 'You can check out up to 10 items at a time.');

  const docs = await db.getAll(...ids.map(id => db.collection('listings').doc(id)));
  const offersSnap = await db.collection('offers').where('buyerId', '==', buyerId).get();
  const accepted = {};
  offersSnap.docs.forEach(d => { const o = d.data(); if (o.status === 'accepted') accepted[o.listingId] = { id: d.id, price: Number(o.agreedPrice || o.offerAmount) }; });

  const now = Date.now();
  return docs.map(d => {
    if (!d.exists) throw new CheckoutError(404, 'One of the items no longer exists.');
    const l = d.data();
    if (l.status !== 'active') throw new CheckoutError(409, `“${l.title}” is no longer available.`);
    if (l.sellerId === buyerId) throw new CheckoutError(400, 'You cannot buy your own listing.');
    const reservedMs = l.reservedUntil?.toMillis ? l.reservedUntil.toMillis() : 0;
    if (reservedMs > now && l.reservedBy !== buyerId) throw new CheckoutError(409, `“${l.title}” is currently reserved by another buyer. Please try again later.`);
    const offer = accepted[d.id];
    return {
      listingId: d.id, title: l.title, sellerId: l.sellerId, sellerName: l.sellerName || '',
      brand: l.brand || '', listingType: l.listingType, partName: l.partName || null, parentToy: l.parentToy || null,
      imageUrl: l.imageUrls?.[0] || null,
      listPrice: Number(l.price), price: offer ? offer.price : Number(l.price), offerId: offer?.id || null,
    };
  });
}

/** Spread a voucher discount across items proportionally (last item absorbs rounding). */
function applyDiscount(items, discount) {
  const subtotal = round2(items.reduce((s, i) => s + i.price, 0));
  let remaining = round2(discount);
  return items.map((i, idx) => {
    const share = idx === items.length - 1 ? remaining : round2(discount * (i.price / subtotal));
    remaining = round2(remaining - share);
    return { ...i, discount: share, amount: round2(i.price - share) };
  });
}

async function quote(buyerId, listingIds, voucherCode) {
  const items = await priceItems(buyerId, listingIds);
  const subtotal = round2(items.reduce((s, i) => s + i.price, 0));
  let voucher = null;
  if (voucherCode) {
    const v = await voucherService.validateAndApplyVoucher(voucherCode, subtotal, buyerId);
    if (v.error) throw new CheckoutError(400, v.error);
    voucher = v;
  }
  const discount = voucher ? voucher.discountAmount : 0;
  const priced = applyDiscount(items, discount);
  return { items: priced, subtotal, discount, total: round2(subtotal - discount), voucher };
}

/** Creates a checkout: reserves the listings atomically, then completes the demonstration payment. */
async function startCheckout({ buyerId, listingIds, voucherCode }) {
  const q = await quote(buyerId, listingIds, voucherCode);
  const provider = 'test'; // demonstration payment (stored as "test" so existing orders stay consistent)

  const checkoutRef = db.collection('checkouts').doc();
  const expiresAt = Date.now() + RESERVATION_MS;

  await db.runTransaction(async tx => {
    const refs = q.items.map(i => db.collection('listings').doc(i.listingId));
    const snaps = await Promise.all(refs.map(r => tx.get(r)));
    const now = Date.now();
    snaps.forEach((s, idx) => {
      const l = s.data();
      const reservedMs = l?.reservedUntil?.toMillis ? l.reservedUntil.toMillis() : 0;
      if (!s.exists || l.status !== 'active') throw new CheckoutError(409, `“${q.items[idx].title}” is no longer available.`);
      if (reservedMs > now && l.reservedBy !== buyerId) throw new CheckoutError(409, `“${q.items[idx].title}” is currently reserved by another buyer.`);
    });
    refs.forEach(r => tx.update(r, { reservedBy: buyerId, reservedUntil: Timestamp.fromMillis(expiresAt), reservedCheckoutId: checkoutRef.id }));
    tx.set(checkoutRef, {
      buyerId, provider, status: 'pending', items: q.items,
      subtotal: q.subtotal, discount: q.discount, total: q.total,
      voucherId: q.voucher?.id || null, voucherCode: q.voucher?.code || null,
      expiresAt: Timestamp.fromMillis(expiresAt), createdAt: FieldValue.serverTimestamp(),
    });
  });

  try {
    await fulfilCheckout(checkoutRef.id, { paymentRef: 'demo' });
  } catch (err) {
    await releaseCheckout(checkoutRef.id, 'failed'); // never leave the items reserved if completing the order fails
    throw err;
  }
  return { checkoutId: checkoutRef.id, completed: true };
}

/** Idempotent: marks listings sold, creates one order per item, records voucher usage, clears cart. */
async function fulfilCheckout(checkoutId, { paymentRef } = {}) {
  const checkoutRef = db.collection('checkouts').doc(checkoutId);
  const result = await db.runTransaction(async tx => {
    const cSnap = await tx.get(checkoutRef);
    if (!cSnap.exists) throw new CheckoutError(404, 'Checkout not found.');
    const c = cSnap.data();
    if (c.status === 'paid') return { already: true, c };
    if (!['pending', 'expired'].includes(c.status)) throw new CheckoutError(409, 'This checkout cannot be completed.');

    const listingRefs = c.items.map(i => db.collection('listings').doc(i.listingId));
    const listingSnaps = await Promise.all(listingRefs.map(r => tx.get(r)));
    const voucherRef = c.voucherId ? db.collection('vouchers').doc(c.voucherId) : null;
    const usageRef   = c.voucherId ? db.collection('voucher_usages').doc(`${c.voucherId}_${c.buyerId}`) : null;
    const cartRef    = db.collection('carts').doc(c.buyerId);
    const [usageSnap, cartSnap] = await Promise.all([usageRef ? tx.get(usageRef) : null, tx.get(cartRef)]);

    // ---- writes ----
    const orderIds = [];
    c.items.forEach((item, idx) => {
      const l = listingSnaps[idx].data();
      // A listing taken by someone else in the meantime should never happen (reservation), but is handled.
      const conflict = !l || (l.status !== 'active' && !(l.status === 'sold' && l.soldCheckoutId === checkoutId));
      const orderRef = db.collection('orders').doc(`${checkoutId}_${item.listingId}`);
      orderIds.push(orderRef.id);
      tx.set(orderRef, {
        checkoutId, listingId: item.listingId, listingTitle: item.title, imageUrl: item.imageUrl,
        brand: item.brand, listingType: item.listingType, partName: item.partName, parentToy: item.parentToy,
        buyerId: c.buyerId, sellerId: item.sellerId, sellerName: item.sellerName,
        listPrice: item.listPrice, amount: item.amount, discountAmount: item.discount, offerId: item.offerId,
        voucherCode: c.voucherCode, provider: c.provider, paymentRef: paymentRef || null,
        simulated: c.provider === 'test',
        status: conflict ? 'cancelled' : 'paid', refundRequired: conflict || false,
        reviewed: false,
        createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
      });
      if (!conflict) {
        tx.update(listingRefs[idx], {
          status: 'sold', soldCheckoutId: checkoutId, soldAt: FieldValue.serverTimestamp(),
          reservedBy: FieldValue.delete(), reservedUntil: FieldValue.delete(), reservedCheckoutId: FieldValue.delete(),
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
      if (item.offerId) tx.update(db.collection('offers').doc(item.offerId), { status: 'completed', updatedAt: FieldValue.serverTimestamp() });
    });

    if (voucherRef && usageSnap && !usageSnap.exists) {
      tx.set(usageRef, { voucherId: c.voucherId, userId: c.buyerId, checkoutId, usedAt: FieldValue.serverTimestamp() });
      tx.update(voucherRef, { currentUses: FieldValue.increment(1) });
    }
    if (cartSnap.exists) {
      const bought = new Set(c.items.map(i => i.listingId));
      tx.set(cartRef, { items: (cartSnap.data().items || []).filter(id => !bought.has(id)), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    }
    tx.update(checkoutRef, { status: 'paid', paidAt: FieldValue.serverTimestamp(), paymentRef: paymentRef || null, orderIds });
    return { already: false, c, orderIds };
  });

  if (!result.already) await notifyAfterPurchase(result.c);
  return result;
}

async function notifyAfterPurchase(c) {
  const bySeller = {};
  c.items.forEach(i => { (bySeller[i.sellerId] ||= []).push(i); });
  await notificationService.notify(c.buyerId, {
    type: 'order', title: 'Payment successful',
    // buyer-side links: sellers who buy find their purchases under the dashboard's "Buying" view
    body: `${c.items.length} item${c.items.length > 1 ? 's' : ''} · RM ${Number(c.total).toFixed(2)}`, link: '/dashboard?view=buying&tab=orders',
  });
  await notificationService.sendOrderEmail(c.buyerId, {
    heading: 'Your order is confirmed', intro: 'Thank you for your purchase. The seller will ship your item soon.',
    items: c.items.map(i => ({ title: i.title, amount: i.amount })), total: c.total, link: '/dashboard?view=buying&tab=orders',
  });
  for (const [sellerId, items] of Object.entries(bySeller)) {
    await notificationService.notify(sellerId, {
      type: 'order', title: 'You made a sale',
      body: `${items.map(i => i.title).join(', ')}. Please ship the item and add a tracking number.`, link: '/dashboard?tab=sales',
    });
    await notificationService.sendOrderEmail(sellerId, {
      heading: 'You made a sale', intro: 'A buyer has paid for your item. Please ship it and add the tracking number in your dashboard.',
      items: items.map(i => ({ title: i.title, amount: i.amount })), link: '/dashboard?tab=sales',
    });
  }
}

/** Releases reservations of an unpaid checkout. */
async function releaseCheckout(checkoutId, status = 'expired') {
  const checkoutRef = db.collection('checkouts').doc(checkoutId);
  await db.runTransaction(async tx => {
    const cSnap = await tx.get(checkoutRef);
    if (!cSnap.exists || cSnap.data().status !== 'pending') return;
    const c = cSnap.data();
    const refs = c.items.map(i => db.collection('listings').doc(i.listingId));
    const snaps = await Promise.all(refs.map(r => tx.get(r)));
    snaps.forEach((s, idx) => {
      if (s.exists && s.data().reservedCheckoutId === checkoutId) {
        tx.update(refs[idx], { reservedBy: FieldValue.delete(), reservedUntil: FieldValue.delete(), reservedCheckoutId: FieldValue.delete() });
      }
    });
    tx.update(checkoutRef, { status, updatedAt: FieldValue.serverTimestamp() });
  });
}

/** The buyer's own checkout summary for the success page (items and total paid). */
async function getCheckoutSummary(checkoutId, buyerId) {
  const snap = await db.collection('checkouts').doc(checkoutId).get();
  if (!snap.exists || snap.data().buyerId !== buyerId) throw new CheckoutError(404, 'Checkout not found.');
  const c = snap.data();
  return { status: c.status, checkoutId, total: c.total, items: (c.items || []).map(i => ({ listingId: i.listingId, title: i.title, amount: i.amount })) };
}

module.exports = { CheckoutError, quote, startCheckout, fulfilCheckout, releaseCheckout, getCheckoutSummary };
