// Want-to-Buy matching: listing <-> alert, with token/synonym-based scoring.
const { db, auth } = require('../lib/firebase');
const { FieldValue } = require('firebase-admin/firestore');
const { coverage, normalize, sideConflict } = require('../lib/util');
const notificationService = require('./notificationService');

const MIN_FIELD_COVERAGE = 0.5; // at least half of the words the buyer typed must be found

/**
 * Returns a score in [0,1] or 0 if not a match.
 * Hard filters: listing type, brand (if given), budget (if given), listing active.
 * Soft text match: part name / parent toy / description tokens, with synonyms & plurals.
 */
function scoreMatch(listing, alert) {
  if (listing.status !== 'active') return 0;
  if (alert.listingType && alert.listingType !== listing.listingType) return 0;
  if (alert.brand && normalize(alert.brand) !== normalize(listing.brand)) return 0;
  if (alert.maxBudget && Number(listing.price) > Number(alert.maxBudget)) return 0;
  if (listing.sellerId === alert.buyerId) return 0;

  const scores = [];
  if (listing.listingType === 'spare_part') {
    if (alert.partName) {
      const hay = `${listing.partName || ''} ${listing.title || ''}`;
      if (sideConflict(alert.partName, hay)) return 0; // "right arm" must not match "left arm"
      const s = coverage(alert.partName, hay);
      if (s < MIN_FIELD_COVERAGE) return 0;
      scores.push(s);
    }
    if (alert.parentToy) {
      const s = coverage(alert.parentToy, `${listing.parentToy || ''} ${listing.series || ''} ${listing.title || ''}`);
      if (s < MIN_FIELD_COVERAGE) return 0;
      scores.push(s);
    }
  } else if (alert.parentToy || alert.description) {
    // Whole toys: compare the alert text against title + series (soft; never blocks a brand match on its own).
    const s = coverage(alert.parentToy || alert.description, `${listing.title || ''} ${listing.series || ''} ${listing.description || ''}`);
    if (alert.parentToy && s < MIN_FIELD_COVERAGE) return 0;
    scores.push(Math.max(s, 0.5));
  }
  return scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 1;
}

async function recordMatch(listing, alert, score) {
  const matchId = `${alert.id}_${listing.id}`; // deterministic id => idempotent
  const ref = db.collection('matches').doc(matchId);
  const created = await db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    if (snap.exists) return false;
    tx.set(ref, {
      wtbAlertId: alert.id, listingId: listing.id, buyerId: alert.buyerId,
      score: Math.round(score * 100) / 100, isRead: false, notifiedAt: FieldValue.serverTimestamp(),
    });
    return true;
  });
  if (!created) return;

  await notificationService.notify(alert.buyerId, {
    type: 'match',
    title: 'New match for your Want-to-Buy alert',
    body: `${listing.title} · RM ${Number(listing.price).toFixed(2)}`,
    link: `/listings/${listing.id}`,
  });
  try {
    const buyer = await auth.getUser(alert.buyerId);
    if (buyer.email) {
      await notificationService.sendMatchEmail({
        to: buyer.email, buyerName: buyer.displayName || 'there',
        listingTitle: listing.title, listingPrice: listing.price, listingId: listing.id, score,
      });
    }
  } catch (err) {
    console.error('[matchService] email error:', err.message);
  }
}

/** Called after a listing is created: check every active alert of the same type. */
async function runMatchingForListing(listing) {
  if (listing.status !== 'active') return;
  const alertSnap = await db.collection('wtb_alerts').where('listingType', '==', listing.listingType).get();
  for (const doc of alertSnap.docs) {
    const alert = { id: doc.id, ...doc.data() };
    if (alert.isActive === false) continue;
    const score = scoreMatch(listing, alert);
    if (score > 0) await recordMatch(listing, alert, score);
  }
}

/** Called after an alert is created: check listings that already exist. Returns number of matches. */
async function runMatchingForAlert(alert) {
  const snap = await db.collection('listings').where('listingType', '==', alert.listingType).get();
  let count = 0;
  for (const doc of snap.docs) {
    const listing = { id: doc.id, ...doc.data() };
    const score = scoreMatch(listing, alert);
    if (score > 0) { await recordMatch(listing, alert, score); count++; }
  }
  return count;
}

module.exports = { runMatchingForListing, runMatchingForAlert, scoreMatch };
