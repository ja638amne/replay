const { auth } = require('../lib/firebase');

/**
 * Verifies the Firebase ID token. `checkRevoked: true` also rejects tokens of
 * users who were banned (disabled) or whose sessions were revoked.
 */
async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }
  try {
    req.user = await auth.verifyIdToken(authHeader.slice(7), true);
    next();
  } catch (err) {
    if (err.code === 'auth/user-disabled') return res.status(403).json({ error: 'This account has been suspended.' });
    return res.status(401).json({ error: 'Your session has expired. Please log in again.' });
  }
}

/** Attaches req.user when a valid token is present; never rejects. */
async function optionalAuth(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    try { req.user = await auth.verifyIdToken(authHeader.slice(7)); } catch { /* anonymous */ }
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user?.admin) return res.status(403).json({ error: 'Admin access required.' });
  next();
}

module.exports = { requireAuth, optionalAuth, requireAdmin };
