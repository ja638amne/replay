// Per-user resources: header summary, cart, wishlist, notifications.
const { db, snapToArr } = require('../lib/firebase');
const { FieldValue } = require('firebase-admin/firestore');
const { enrichListings } = require('../lib/sellers');
const { toMillis } = require('../lib/util');

const MAX_CART = 10;
const MAX_WISHLIST = 200;

async function listingsByIds(ids) {
  if (!ids.length) return [];
  const docs = await db.getAll(...ids.map(id => db.collection('listings').doc(id)));
  return docs.filter(d => d.exists).map(d => ({ id: d.id, ...d.data() }));
}

/** GET /api/me/summary — tiny payload polled by the header. */
async function getSummary(req, res) {
  try {
    const uid = req.user.uid;
    const [cart, wish, unreadNotif, convos] = await Promise.all([
      db.collection('carts').doc(uid).get(),
      db.collection('wishlists').doc(uid).get(),
      db.collection('notifications').where('userId', '==', uid).where('isRead', '==', false).count().get(),
      db.collection('conversations').where('participants', 'array-contains', uid).get(),
    ]);
    const unreadMessages = convos.docs.reduce((n, d) => n + (d.data().unread?.[uid] || 0), 0);
    res.json({
      cartIds: cart.exists ? (cart.data().items || []) : [],
      wishlistIds: wish.exists ? (wish.data().items || []) : [],
      unreadNotifications: unreadNotif.data().count,
      unreadMessages,
    });
  } catch (err) {
    console.error('[me.getSummary]', err.message);
    res.status(500).json({ error: 'Failed to load account summary' });
  }
}

// ---------- Cart ----------
async function getCart(req, res) {
  try {
    const doc = await db.collection('carts').doc(req.user.uid).get();
    const ids = doc.exists ? (doc.data().items || []) : [];
    const listings = await enrichListings(await listingsByIds(ids));
    const byId = Object.fromEntries(listings.map(l => [l.id, l]));
    const items = ids.map(id => byId[id]).filter(Boolean).map(l => ({
      ...l, available: l.status === 'active' && !l.reserved,
    }));
    res.json({ data: items });
  } catch (err) {
    console.error('[me.getCart]', err.message);
    res.status(500).json({ error: 'Failed to load cart' });
  }
}

async function addToCart(req, res) {
  try {
    const listingDoc = await db.collection('listings').doc(req.params.listingId).get();
    if (!listingDoc.exists || listingDoc.data().status !== 'active') return res.status(404).json({ error: 'This item is no longer available.' });
    if (listingDoc.data().sellerId === req.user.uid) return res.status(400).json({ error: 'You cannot add your own listing to your cart.' });
    const ref = db.collection('carts').doc(req.user.uid);
    const items = await db.runTransaction(async tx => {
      const snap = await tx.get(ref);
      const current = snap.exists ? (snap.data().items || []) : [];
      if (current.includes(req.params.listingId)) return current;
      if (current.length >= MAX_CART) throw Object.assign(new Error(`Your cart can hold up to ${MAX_CART} items.`), { status: 400 });
      const next = [...current, req.params.listingId];
      tx.set(ref, { items: next, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      return next;
    });
    res.json({ cartIds: items });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    console.error('[me.addToCart]', err.message);
    res.status(500).json({ error: 'Failed to add to cart' });
  }
}

async function removeFromCart(req, res) {
  try {
    const ref = db.collection('carts').doc(req.user.uid);
    await ref.set({ items: FieldValue.arrayRemove(req.params.listingId), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    const snap = await ref.get();
    res.json({ cartIds: snap.data()?.items || [] });
  } catch (err) {
    console.error('[me.removeFromCart]', err.message);
    res.status(500).json({ error: 'Failed to remove from cart' });
  }
}

// ---------- Wishlist ----------
async function getWishlist(req, res) {
  try {
    const doc = await db.collection('wishlists').doc(req.user.uid).get();
    const ids = doc.exists ? (doc.data().items || []) : [];
    const listings = await enrichListings(await listingsByIds(ids));
    const byId = Object.fromEntries(listings.map(l => [l.id, l]));
    res.json({ data: [...ids].reverse().map(id => byId[id]).filter(l => l && l.status !== 'removed') });
  } catch (err) {
    console.error('[me.getWishlist]', err.message);
    res.status(500).json({ error: 'Failed to load wishlist' });
  }
}

async function toggleWishlist(req, res, add) {
  try {
    if (add) {
      const listingDoc = await db.collection('listings').doc(req.params.listingId).get();
      if (!listingDoc.exists) return res.status(404).json({ error: 'Listing not found' });
    }
    const ref = db.collection('wishlists').doc(req.user.uid);
    const items = await db.runTransaction(async tx => {
      const snap = await tx.get(ref);
      let current = snap.exists ? (snap.data().items || []) : [];
      current = current.filter(id => id !== req.params.listingId);
      if (add) {
        if (current.length >= MAX_WISHLIST) throw Object.assign(new Error('Your wishlist is full.'), { status: 400 });
        current.push(req.params.listingId);
      }
      tx.set(ref, { items: current, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      return current;
    });
    res.json({ wishlistIds: items });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    console.error('[me.toggleWishlist]', err.message);
    res.status(500).json({ error: 'Failed to update wishlist' });
  }
}

// ---------- Notifications ----------
async function getNotifications(req, res) {
  try {
    const snap = await db.collection('notifications').where('userId', '==', req.user.uid).get();
    const data = snapToArr(snap).sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)).slice(0, 50);
    res.json({ data });
  } catch (err) {
    console.error('[me.getNotifications]', err.message);
    res.status(500).json({ error: 'Failed to load notifications' });
  }
}

async function markNotificationsRead(req, res) {
  try {
    const snap = await db.collection('notifications').where('userId', '==', req.user.uid).where('isRead', '==', false).get();
    const target = req.body?.id ? snap.docs.filter(d => d.id === req.body.id) : snap.docs;
    for (let i = 0; i < target.length; i += 400) {
      const batch = db.batch();
      target.slice(i, i + 400).forEach(d => batch.update(d.ref, { isRead: true }));
      await batch.commit();
    }
    res.status(204).send();
  } catch (err) {
    console.error('[me.markNotificationsRead]', err.message);
    res.status(500).json({ error: 'Failed to update notifications' });
  }
}

module.exports = {
  getSummary, getCart, addToCart, removeFromCart, getWishlist,
  addToWishlist: (req, res) => toggleWishlist(req, res, true),
  removeFromWishlist: (req, res) => toggleWishlist(req, res, false),
  getNotifications, markNotificationsRead,
};
