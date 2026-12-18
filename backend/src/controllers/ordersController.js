// Order tracking (ship / receive) and seller reviews.
const { db, snapToArr } = require('../lib/firebase');
const { FieldValue } = require('firebase-admin/firestore');
const { toMillis } = require('../lib/util');
const { notify } = require('../services/notificationService');

/** PATCH /api/orders/:id/ship { courier, trackingNumber } — seller, paid -> shipped */
async function markShipped(req, res) {
  try {
    const ref = db.collection('orders').doc(req.params.id);
    const doc = await ref.get();
    if (!doc.exists || doc.data().sellerId !== req.user.uid) return res.status(404).json({ error: 'Order not found' });
    if (doc.data().status !== 'paid') return res.status(400).json({ error: 'Only paid orders can be marked as shipped.' });
    const { courier, trackingNumber } = req.body;
    await ref.update({ status: 'shipped', courier, trackingNumber, shippedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
    await notify(doc.data().buyerId, {
      type: 'order', title: 'Your order has been shipped',
      body: `${doc.data().listingTitle} · ${courier} ${trackingNumber}`, link: '/dashboard?view=buying&tab=orders',
    });
    const updated = await ref.get();
    res.json({ data: { id: updated.id, ...updated.data() } });
  } catch (err) {
    console.error('[orders.markShipped]', err.message);
    res.status(500).json({ error: 'Failed to update order' });
  }
}

/** PATCH /api/orders/:id/receive — buyer, shipped -> completed */
async function markReceived(req, res) {
  try {
    const ref = db.collection('orders').doc(req.params.id);
    const doc = await ref.get();
    if (!doc.exists || doc.data().buyerId !== req.user.uid) return res.status(404).json({ error: 'Order not found' });
    if (doc.data().status !== 'shipped') return res.status(400).json({ error: 'You can confirm receipt once the order has been shipped.' });
    await ref.update({ status: 'completed', receivedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
    await notify(doc.data().sellerId, {
      type: 'order', title: 'Order completed', body: `The buyer received ${doc.data().listingTitle}.`, link: '/dashboard?tab=sales',
    });
    const updated = await ref.get();
    res.json({ data: { id: updated.id, ...updated.data() } });
  } catch (err) {
    console.error('[orders.markReceived]', err.message);
    res.status(500).json({ error: 'Failed to update order' });
  }
}

/** POST /api/orders/:id/review { rating 1-5, comment } — buyer, completed orders, once. Updates seller aggregate atomically. */
async function reviewOrder(req, res) {
  try {
    const orderRef  = db.collection('orders').doc(req.params.id);
    const reviewRef = db.collection('reviews').doc(req.params.id);
    const rating    = Number(req.body.rating);
    const comment   = (req.body.comment || '').trim();

    const review = await db.runTransaction(async tx => {
      const [orderSnap, reviewSnap] = await Promise.all([tx.get(orderRef), tx.get(reviewRef)]);
      if (!orderSnap.exists || orderSnap.data().buyerId !== req.user.uid) throw Object.assign(new Error('Order not found'), { status: 404 });
      const order = orderSnap.data();
      if (order.status !== 'completed') throw Object.assign(new Error('You can review the seller after you confirm the item was received.'), { status: 400 });
      if (reviewSnap.exists || order.reviewed) throw Object.assign(new Error('You have already reviewed this order.'), { status: 409 });

      const buyerSnap = await tx.get(db.collection('users').doc(req.user.uid));
      const data = {
        orderId: orderRef.id, listingId: order.listingId, listingTitle: order.listingTitle,
        sellerId: order.sellerId, buyerId: req.user.uid,
        buyerName: buyerSnap.exists ? (buyerSnap.data().displayName || buyerSnap.data().username || 'Buyer') : 'Buyer',
        rating, comment, createdAt: FieldValue.serverTimestamp(),
      };
      tx.set(reviewRef, data);
      tx.update(orderRef, { reviewed: true, updatedAt: FieldValue.serverTimestamp() });
      tx.set(db.collection('users').doc(order.sellerId), {
        ratingSum: FieldValue.increment(rating), ratingCount: FieldValue.increment(1),
      }, { merge: true });
      return data;
    });

    await notify(review.sellerId, {
      type: 'review', title: `New ${rating}-star review`, body: comment ? `“${comment.slice(0, 120)}”` : review.listingTitle, link: '/dashboard?tab=reviews',
    });
    res.status(201).json({ data: { id: reviewRef.id, ...review } });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    console.error('[orders.reviewOrder]', err.message);
    res.status(500).json({ error: 'Failed to submit review' });
  }
}

/** GET /api/orders/reviews/seller/:uid — public reviews for a seller. */
async function getSellerReviews(req, res) {
  try {
    const snap = await db.collection('reviews').where('sellerId', '==', req.params.uid).get();
    const data = snapToArr(snap).sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)).slice(0, 50)
      .map(({ buyerId, ...r }) => r); // don't expose buyer uid
    res.json({ data });
  } catch (err) {
    console.error('[orders.getSellerReviews]', err.message);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
}

module.exports = { markShipped, markReceived, reviewOrder, getSellerReviews };
