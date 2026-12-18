/**
 * Development-only activity feed: keeps the latest API actions in memory and serves a live page at
 * http://localhost:4000/dev/activity. Records method, path, status, duration and the signed-in user's
 * email only. Request bodies, headers, tokens and query strings are never stored.
 * Disabled when NODE_ENV=production, and the page only answers requests from this computer.
 */
const path = require('path');
const express = require('express');

const MAX = 500;
const entries = [];
let seq = 0;

// plain-English names for each route (first match wins)
const LABELS = [
  ['POST',   /^\/api\/listings$/,                       'Created a listing'],
  ['PATCH',  /^\/api\/listings\/[^/]+$/,                'Edited a listing'],
  ['DELETE', /^\/api\/listings\/[^/]+$/,                'Deleted a listing'],
  ['GET',    /^\/api\/listings\/mine$/,                 'Viewed own listings'],
  ['GET',    /^\/api\/listings\/[^/]+\/insights$/,      'Viewed listing insights'],
  ['GET',    /^\/api\/listings\/[^/]+$/,                'Opened a listing'],
  ['GET',    /^\/api\/listings$/,                       'Searched / browsed listings'],
  ['GET',    /^\/api\/explore/,                         'Browsed Explore'],
  ['POST',   /^\/api\/wtb$/,                            'Created a Want-to-Buy alert'],
  ['DELETE', /^\/api\/wtb\/[^/]+$/,                     'Deleted a Want-to-Buy alert'],
  ['PATCH',  /^\/api\/wtb\/[^/]+\/read$/,               'Read a WTB match'],
  ['GET',    /^\/api\/wtb$/,                            'Viewed Want-to-Buy alerts'],
  ['POST',   /^\/api\/offers$/,                         'Made a price offer'],
  ['PATCH',  /^\/api\/offers\/[^/]+\/buyer$/,           'Buyer answered a counter-offer'],
  ['PATCH',  /^\/api\/offers\/[^/]+$/,                  'Seller answered an offer'],
  ['GET',    /^\/api\/offers/,                          'Viewed offers'],
  ['POST',   /^\/api\/checkout\/quote$/,                'Calculated checkout total'],
  ['POST',   /^\/api\/checkout\/session$/,              'Placed an order (checkout)'],
  ['GET',    /^\/api\/checkout\/validate-voucher/,      'Checked a voucher code'],
  ['GET',    /^\/api\/checkout\/sales$/,                'Viewed sales'],
  ['GET',    /^\/api\/checkout/,                        'Viewed orders'],
  ['PATCH',  /^\/api\/orders\/[^/]+\/ship$/,            'Seller shipped an order'],
  ['PATCH',  /^\/api\/orders\/[^/]+\/receive$/,         'Buyer confirmed receipt'],
  ['POST',   /^\/api\/orders\/[^/]+\/review$/,          'Left a review'],
  ['GET',    /^\/api\/orders\/reviews/,                 'Viewed seller reviews'],
  ['POST',   /^\/api\/me\/cart\//,                      'Added to cart'],
  ['DELETE', /^\/api\/me\/cart\//,                      'Removed from cart'],
  ['POST',   /^\/api\/me\/wishlist\//,                  'Added to wishlist'],
  ['DELETE', /^\/api\/me\/wishlist\//,                  'Removed from wishlist'],
  ['POST',   /^\/api\/me\/notifications\/read$/,        'Marked notifications read'],
  ['GET',    /^\/api\/me\//,                            'Loaded account data'],
  ['POST',   /^\/api\/conversations\/[^/]+\/messages$/, 'Sent a chat message'],
  ['POST',   /^\/api\/conversations$/,                  'Started a chat'],
  ['GET',    /^\/api\/conversations/,                   'Viewed chats'],
  ['POST',   /^\/api\/profile\/me$/,                    'Registered a profile'],
  ['PATCH',  /^\/api\/profile\/me$/,                    'Updated profile'],
  ['GET',    /^\/api\/profile/,                         'Viewed a profile'],
  ['POST',   /^\/api\/uploads/,                         'Uploaded a photo'],
  ['POST',   /^\/api\/stats\/reports$/,                 'Reported a listing'],
  ['POST',   /^\/api\/stats\/search-click$/,            'Clicked a search result'],
  ['GET',    /^\/api\/stats/,                           'Loaded statistics'],
  ['PATCH',  /^\/api\/admin\/users\/[^/]+\/verify$/,    'Admin verified a user'],
  ['PATCH',  /^\/api\/admin\/users\/[^/]+\/ban$/,       'Admin banned / unbanned a user'],
  ['PATCH',  /^\/api\/admin\/users\/[^/]+\/role$/,      'Admin changed a user role'],
  ['PATCH',  /^\/api\/admin\/listings\/[^/]+\/remove$/, 'Admin removed a listing'],
  ['PATCH',  /^\/api\/admin\/listings\/[^/]+\/restore$/,'Admin restored a listing'],
  ['PATCH',  /^\/api\/admin\/reports\/[^/]+$/,          'Admin resolved a report'],
  ['POST',   /^\/api\/admin\/vouchers$/,                'Admin created a voucher'],
  ['PATCH',  /^\/api\/admin\/vouchers\/[^/]+\/toggle$/, 'Admin turned a voucher on / off'],
  ['DELETE', /^\/api\/admin\/vouchers\/[^/]+$/,         'Admin deleted a voucher'],
  ['GET',    /^\/api\/admin/,                           'Admin viewed dashboard data'],
];

function label(method, p) {
  const hit = LABELS.find(([m, re]) => m === method && re.test(p));
  return hit ? hit[2] : `${method} ${p}`;
}

function push(e) {
  e.id = ++seq;
  e.time = Date.now();
  entries.push(e);
  if (entries.length > MAX) entries.shift();
}

const enabled = process.env.NODE_ENV !== 'production';

/** Records every /api request (except image downloads) when it finishes. */
function recorder(req, res, next) {
  if (!enabled || req.method === 'OPTIONS' || !req.path.startsWith('/api/') || req.path.startsWith('/api/images')) return next();
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const p = req.originalUrl.split('?')[0];
    push({
      kind: 'request',
      method: req.method,
      path: p,
      action: label(req.method, p),
      status: res.statusCode,
      ms: Number((process.hrtime.bigint() - start) / 1000000n),
      user: req.user ? (req.user.email || req.user.uid) : '',
      admin: !!req.user?.admin,
    });
  });
  next();
}

/** Copies backend warnings and errors (for example failed emails) into the feed as well. */
function captureConsole() {
  if (!enabled) return;
  for (const level of ['warn', 'error']) {
    const orig = console[level].bind(console);
    console[level] = (...args) => {
      orig(...args);
      const text = args.map((a) => (a instanceof Error ? a.message : typeof a === 'string' ? a : JSON.stringify(a))).join(' ');
      push({ kind: level, action: text.slice(0, 400) });
    };
  }
}

function localOnly(req, res, next) {
  const ip = req.socket.remoteAddress || '';
  if (ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1') return next();
  return res.status(404).json({ error: 'Route not found' });
}

const router = express.Router();
if (enabled) {
  router.use(localOnly);
  router.get('/activity', (_, res) => res.sendFile(path.join(__dirname, '..', 'dev', 'activity.html')));
  router.get('/activity.js', (_, res) => res.sendFile(path.join(__dirname, '..', 'dev', 'activity.js')));
  router.get('/activity/feed', (req, res) => {
    const after = Number(req.query.after) || 0;
    res.json({ entries: entries.filter((e) => e.id > after), startedAt: bootTime });
  });
  router.post('/activity/clear', (_, res) => { entries.length = 0; res.json({ ok: true }); });
}
const bootTime = Date.now();

module.exports = { recorder, captureConsole, devRouter: router };
