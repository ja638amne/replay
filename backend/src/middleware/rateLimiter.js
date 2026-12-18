const rateLimit = require('express-rate-limit');

// Limits on signed-in actions count per account (req.user is set by requireAuth, which runs first),
// so several people using the same network or computer do not share one quota.
// Requests without a signed-in user fall back to the IP address.
const perUser = (req) => (req.user?.uid ? `user:${req.user.uid}` : req.ip);

const limiter = (windowMs, max, error, byUser = true) => rateLimit({
  windowMs, max, standardHeaders: true, legacyHeaders: false, message: { error },
  ...(byUser && { keyGenerator: perUser }),
});

// Generous global cap per IP: the app polls a small summary endpoint every 30 s.
const globalRateLimiter  = limiter(15 * 60 * 1000, 1000, 'Too many requests. Please try again later.', false);
const uploadRateLimiter  = limiter(60 * 60 * 1000, 30,   'Listing limit reached. You can create up to 30 listings per hour.');
const imageRateLimiter   = limiter(60 * 60 * 1000, 90,   'Too many photo uploads. Please wait a while before adding more.');
const wtbRateLimiter     = limiter(24 * 60 * 60 * 1000, 30, 'WTB alert limit reached. Maximum 30 alerts per day.');
const offerRateLimiter   = limiter(60 * 60 * 1000, 20,   'Too many offers sent. Please wait before sending more.');
const messageRateLimiter = limiter(60 * 1000, 20,        'You are sending messages too quickly. Please slow down.');
const reportRateLimiter  = limiter(60 * 60 * 1000, 10,   'Too many reports submitted. Please try again later.');
const checkoutRateLimiter = limiter(10 * 60 * 1000, 20,  'Too many checkout attempts. Please wait a few minutes.');

module.exports = {
  globalRateLimiter, uploadRateLimiter, wtbRateLimiter, offerRateLimiter,
  messageRateLimiter, reportRateLimiter, checkoutRateLimiter, imageRateLimiter,
};
