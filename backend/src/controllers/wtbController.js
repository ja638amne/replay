const { db, snapToArr } = require('../lib/firebase');
const { FieldValue }    = require('firebase-admin/firestore');
const matchService      = require('../services/matchService');

async function getMyAlerts(req, res) {
  try {
    const snapshot = await db.collection('wtb_alerts')
      .where('buyerId', '==', req.user.uid)
      .get();

    const alerts = snapToArr(snapshot)
      .filter(a => a.isActive !== false)
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));

    const alertsWithMatches = await Promise.all(alerts.map(async alert => {
      const matchSnap = await db.collection('matches')
        .where('wtbAlertId', '==', alert.id)
        .get();

      const sortedDocs = [...matchSnap.docs].sort((a, b) => (b.data().notifiedAt?.seconds || 0) - (a.data().notifiedAt?.seconds || 0));
      const matches = await Promise.all(sortedDocs.map(async m => {
        const mData      = { id: m.id, ...m.data() };
        const listingDoc = await db.collection('listings').doc(mData.listingId).get();
        return {
          ...mData,
          listing: listingDoc.exists ? {
            id:     listingDoc.id,
            title:  listingDoc.data().title,
            price:  listingDoc.data().price,
            status: listingDoc.data().status,
            imageUrl: listingDoc.data().imageUrls?.[0] || null,
          } : null,
        };
      }));

      return { ...alert, matches };
    }));

    res.json({ data: alertsWithMatches });
  } catch (err) {
    console.error('[wtbController.getMyAlerts]', err.message);
    res.status(500).json({ error: 'Failed to fetch WTB alerts' });
  }
}

async function createAlert(req, res) {
  try {
    // Frontend sends snake_case; normalize to camelCase for Firestore
    // so matchService queries work correctly
    const {
      listing_type,
      part_name,
      parent_toy,
      max_budget,
      brand,
      description,
    } = req.body;

    const payload = {
      listingType:  listing_type,
      brand:        brand        || null,
      partName:     part_name    || null,
      parentToy:    parent_toy   || null,
      maxBudget:    max_budget   ? Number(max_budget) : null,
      description:  description  || null,
      buyerId:      req.user.uid,
      isActive:     true,
      createdAt:    FieldValue.serverTimestamp(),
    };

    // Remove null fields to keep Firestore clean
    Object.keys(payload).forEach(k => payload[k] === null && delete payload[k]);

    if (!payload.brand && !payload.partName && !payload.parentToy && !payload.description) {
      return res.status(422).json({ error: 'Please describe what you are looking for (brand, toy, part or notes).' });
    }

    const ref  = await db.collection('wtb_alerts').add(payload);
    const snap = await ref.get();
    const alert = { id: snap.id, ...snap.data() };

    // Check listings that already exist so buyers get instant matches.
    let instantMatches = 0;
    try { instantMatches = await matchService.runMatchingForAlert(alert); } catch (e) { console.error('[wtb] instant matching failed:', e.message); }

    res.status(201).json({ data: { ...alert, matches: [] }, instantMatches });
  } catch (err) {
    console.error('[wtbController.createAlert]', err.message);
    res.status(500).json({ error: 'Failed to create WTB alert' });
  }
}

async function markRead(req, res) {
  try {
    const matchSnap = await db.collection('matches')
      .where('wtbAlertId', '==', req.params.id)
      .where('buyerId',    '==', req.user.uid)
      .get();

    const batch = db.batch();
    matchSnap.docs.forEach(doc => batch.update(doc.ref, { isRead: true }));
    await batch.commit();

    res.status(204).send();
  } catch (err) {
    console.error('[wtbController.markRead]', err.message);
    res.status(500).json({ error: 'Failed to mark as read' });
  }
}

async function deleteAlert(req, res) {
  try {
    const ref = db.collection('wtb_alerts').doc(req.params.id);
    const doc = await ref.get();

    if (!doc.exists || doc.data().buyerId !== req.user.uid) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await ref.update({ isActive: false });
    res.status(204).send();
  } catch (err) {
    console.error('[wtbController.deleteAlert]', err.message);
    res.status(500).json({ error: 'Failed to delete alert' });
  }
}

module.exports = { getMyAlerts, createAlert, markRead, deleteAlert };
