const { db, snapToArr } = require('../lib/firebase');
const { FieldValue }    = require('firebase-admin/firestore');
const { enrichListings } = require('../lib/sellers');

async function getMyProfile(req, res) {
  try {
    const doc = await db.collection('users').doc(req.user.uid).get();
    if (!doc.exists) return res.status(404).json({ error: 'Profile not found' });
    const d = doc.data();
    res.json({ data: { uid: doc.id, ...d, ratingAvg: d.ratingCount ? Math.round((d.ratingSum / d.ratingCount) * 10) / 10 : null, ratingCount: d.ratingCount || 0 } });
  } catch (err) {
    console.error('[profileController.getMyProfile]', err.message);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
}

/**
 * POST /api/profile/me: creates the profile for a newly registered account.
 * Usernames are unique (checked inside a transaction); the role can only be buyer or seller;
 * calling it again for an existing profile returns that profile (safe to retry).
 */
async function createMyProfile(req, res) {
  try {
    const uid = req.user.uid;
    const username = req.body.username.trim().toLowerCase();
    const ref = db.collection('users').doc(uid);
    const result = await db.runTransaction(async tx => {
      const existing = await tx.get(ref);
      if (existing.exists) return { status: 200, data: existing.data() };
      const taken = await tx.get(db.collection('users').where('username', '==', username).limit(1));
      if (!taken.empty) return { status: 409 };
      const data = {
        username,
        displayName: req.body.displayName.trim(),
        email:       String(req.user.email || '').toLowerCase(),
        role:        req.body.role,
        verified:    false,
        createdAt:   FieldValue.serverTimestamp(),
      };
      tx.set(ref, data);
      return { status: 201, data };
    });
    if (result.status === 409) return res.status(409).json({ error: 'That username is already taken. Please choose another one.' });
    res.status(result.status).json({ data: { uid, username: result.data.username, role: result.data.role } });
  } catch (err) {
    console.error('[profileController.createMyProfile]', err.message);
    res.status(500).json({ error: 'Could not create your profile. Please try again.' });
  }
}

async function updateMyProfile(req, res) {
  try {
    const { displayName, bio, location, avatarUrl } = req.body;
    const updates = {};
    if (displayName !== undefined) updates.displayName = displayName;
    if (bio         !== undefined) updates.bio         = bio;
    if (location    !== undefined) updates.location    = location;
    if (avatarUrl   !== undefined) updates.avatarUrl   = avatarUrl;
    updates.updatedAt = FieldValue.serverTimestamp();

    await db.collection('users').doc(req.user.uid).set(updates, { merge: true });
    const doc = await db.collection('users').doc(req.user.uid).get();
    res.json({ data: { uid: doc.id, ...doc.data() } });
  } catch (err) {
    console.error('[profileController.updateMyProfile]', err.message);
    res.status(500).json({ error: 'Failed to update profile' });
  }
}

async function getPublicProfile(req, res) {
  try {
    const snap = await db.collection('users')
      .where('username', '==', req.params.username.toLowerCase())
      .limit(1).get();

    if (snap.empty) return res.status(404).json({ error: 'User not found' });

    const doc  = snap.docs[0];
    const data = doc.data();

    // Fetch seller's active listings
    const listingsSnap = await db.collection('listings')
      .where('sellerId', '==', doc.id)
      .where('status',   '==', 'active')
      .get();

    const [listings, salesSnap] = await Promise.all([
      enrichListings(snapToArr(listingsSnap).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).slice(0, 24)),
      db.collection('orders').where('sellerId', '==', doc.id).get(),
    ]);
    const sales = salesSnap.docs.filter(d => ['paid', 'shipped', 'completed'].includes(d.data().status)).length;

    res.json({
      data: {
        uid:         doc.id,
        username:    data.username,
        displayName: data.displayName,
        bio:         data.bio,
        location:    data.location,
        avatarUrl:   data.avatarUrl,
        verified:    data.verified,
        role:        data.role,
        createdAt:   data.createdAt,
        ratingAvg:   data.ratingCount ? Math.round((data.ratingSum / data.ratingCount) * 10) / 10 : null,
        ratingCount: data.ratingCount || 0,
        salesCount:  sales,
        listings,
      },
    });
  } catch (err) {
    console.error('[profileController.getPublicProfile]', err.message);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
}

module.exports = { getMyProfile, createMyProfile, updateMyProfile, getPublicProfile };
