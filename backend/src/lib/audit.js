const { db } = require('./firebase');
const { FieldValue } = require('firebase-admin/firestore');

/**
 * Records an admin action in `admin_audit` (who did what, to which record, and why).
 * Never throws: a logging failure must not undo or block the admin action itself.
 */
async function logAdminAction(req, { action, targetType, targetId, summary, reason = null, meta = null }) {
  try {
    await db.collection('admin_audit').add({
      action, targetType, targetId: String(targetId), summary,
      reason: reason || null,
      meta: meta || null,
      adminUid: req.user.uid,
      adminEmail: req.user.email || null,
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch (err) {
    console.error('[audit] could not record admin action:', action, err.message);
  }
}

module.exports = { logAdminAction };
