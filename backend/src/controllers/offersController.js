const { db, snapToArr } = require('../lib/firebase');
const { FieldValue } = require('firebase-admin/firestore');
const { notify } = require('../services/notificationService');

const rm = (n) => `RM ${Number(n).toFixed(2)}`;

async function createOffer(req, res) {
  try {
    const { listingId, offerAmount, message } = req.body;

    const listingDoc = await db.collection('listings').doc(listingId).get();
    if (!listingDoc.exists || listingDoc.data().status !== 'active') {
      return res.status(404).json({ error: 'Listing not found or no longer available' });
    }

    const listing = listingDoc.data();

    if (listing.sellerId === req.user.uid) {
      return res.status(400).json({ error: 'You cannot make an offer on your own listing' });
    }
    if (!listing.isNegotiable) {
      return res.status(400).json({ error: 'This listing does not accept offers. It is sold at a fixed price.' });
    }
    if (Number(offerAmount) >= Number(listing.price)) {
      return res.status(400).json({ error: 'Your offer is not lower than the listed price. You can buy it directly instead.' });
    }

    // Upsert: one active offer per buyer per listing
    const existing = await db.collection('offers')
      .where('listingId', '==', listingId)
      .where('buyerId',   '==', req.user.uid)
      .limit(1).get();

    let ref;
    if (!existing.empty) {
      ref = existing.docs[0].ref;
      await ref.update({ offerAmount, message: message || '', status: 'pending', counterAmount: null, agreedPrice: null, updatedAt: FieldValue.serverTimestamp() });
    } else {
      ref = await db.collection('offers').add({
        listingId,
        buyerId:      req.user.uid,
        sellerId:     listing.sellerId,
        listingTitle: listing.title,
        offerAmount,
        message:      message || '',
        status:       'pending',
        counterAmount: null,
        agreedPrice:   null,
        createdAt:    FieldValue.serverTimestamp(),
        updatedAt:    FieldValue.serverTimestamp(),
      });
    }

    const snap = await ref.get();
    await notify(listing.sellerId, {
      type: 'offer', title: 'New offer received', body: `${rm(offerAmount)} for ${listing.title}`, link: '/dashboard?tab=offers',
    });
    res.status(201).json({ data: { id: snap.id, ...snap.data() } });
  } catch (err) {
    console.error('[offersController.createOffer]', err.message);
    res.status(500).json({ error: 'Failed to send offer' });
  }
}

async function getOffersForListing(req, res) {
  try {
    const listingDoc = await db.collection('listings').doc(req.params.id).get();
    if (!listingDoc.exists || listingDoc.data().sellerId !== req.user.uid) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const snapshot = await db.collection('offers')
      .where('listingId', '==', req.params.id)
      .get();
    const data = snapToArr(snapshot).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    res.json({ data });
  } catch (err) {
    console.error('[offersController.getOffersForListing]', err.message);
    res.status(500).json({ error: 'Failed to fetch offers' });
  }
}

// Seller responds: accept / reject / counter
// Works on both 'pending' and 'buyer_countered' offers
async function respondToOffer(req, res) {
  try {
    const ref = db.collection('offers').doc(req.params.id);
    const doc = await ref.get();

    if (!doc.exists || doc.data().sellerId !== req.user.uid) {
      return res.status(403).json({ error: 'Not authorized or offer not found' });
    }

    const allowed = ['pending', 'buyer_countered'];
    if (!allowed.includes(doc.data().status)) {
      return res.status(400).json({ error: 'This offer cannot be responded to in its current state' });
    }

    const { status, counterAmount } = req.body;
    const updates = { status, updatedAt: FieldValue.serverTimestamp() };

    if (status === 'countered' && counterAmount) {
      updates.counterAmount = Number(counterAmount);
    }
    if (status === 'accepted') {
      // Agreed price = buyer's current offer amount
      updates.agreedPrice = doc.data().offerAmount;
    }

    await ref.update(updates);
    const updated = await ref.get();
    const o = updated.data();
    const msg = {
      accepted:  { title: 'Your offer was accepted', body: `${rm(o.agreedPrice)} for ${o.listingTitle}. You can now pay.` },
      rejected:  { title: 'Your offer was declined', body: `${o.listingTitle}` },
      countered: { title: 'The seller sent a counter-offer', body: `${rm(o.counterAmount)} for ${o.listingTitle}` },
    }[status];
    // buyer-side link: sellers who buy see this under their dashboard's "Buying" view (buyers ignore `view`)
    await notify(o.buyerId, { type: 'offer', ...msg, link: '/dashboard?view=buying&tab=offers' });
    res.json({ data: { id: updated.id, ...o } });
  } catch (err) {
    console.error('[offersController.respondToOffer]', err.message);
    res.status(500).json({ error: 'Failed to respond to offer' });
  }
}

// Buyer responds to a seller counter: accept it or send a new price
async function buyerRespondToOffer(req, res) {
  try {
    const ref = db.collection('offers').doc(req.params.id);
    const doc = await ref.get();

    if (!doc.exists || doc.data().buyerId !== req.user.uid) {
      return res.status(403).json({ error: 'Not authorized or offer not found' });
    }

    if (doc.data().status !== 'countered') {
      return res.status(400).json({ error: 'No seller counter to respond to' });
    }

    const { action, offerAmount } = req.body;
    let updates;

    if (action === 'accept') {
      // Accept seller's counter price
      updates = {
        status:      'accepted',
        agreedPrice: doc.data().counterAmount,
        updatedAt:   FieldValue.serverTimestamp(),
      };
    } else {
      // Buyer sends a new counter price
      updates = {
        status:      'buyer_countered',
        offerAmount: Number(offerAmount),
        updatedAt:   FieldValue.serverTimestamp(),
      };
    }

    await ref.update(updates);
    const updated = await ref.get();
    const o = updated.data();
    await notify(o.sellerId, action === 'accept'
      ? { type: 'offer', title: 'The buyer accepted your counter-offer', body: `${rm(o.agreedPrice)} for ${o.listingTitle}`, link: '/dashboard?tab=offers' }
      : { type: 'offer', title: 'The buyer sent a new offer', body: `${rm(o.offerAmount)} for ${o.listingTitle}`, link: '/dashboard?tab=offers' });
    res.json({ data: { id: updated.id, ...o } });
  } catch (err) {
    console.error('[offersController.buyerRespondToOffer]', err.message);
    res.status(500).json({ error: 'Failed to respond to offer' });
  }
}

async function getMyOffers(req, res) {
  try {
    const snapshot = await db.collection('offers')
      .where('buyerId', '==', req.user.uid)
      .get();
    const data = snapToArr(snapshot).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    res.json({ data });
  } catch (err) {
    console.error('[offersController.getMyOffers]', err.message);
    res.status(500).json({ error: 'Failed to fetch offers' });
  }
}

module.exports = { createOffer, getOffersForListing, respondToOffer, buyerRespondToOffer, getMyOffers };
