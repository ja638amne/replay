const { db, snapToArr } = require('../lib/firebase');
const { toMillis } = require('../lib/util');
const checkoutService = require('../services/checkoutService');

function sendError(res, err, fallback) {
  if (err instanceof checkoutService.CheckoutError) return res.status(err.status).json({ error: err.message });
  console.error(`[checkout] ${fallback}:`, err.message);
  return res.status(500).json({ error: fallback });
}

/** POST /api/checkout/quote { listingIds, voucherCode? } — price preview incl. voucher & accepted offers. */
async function getQuote(req, res) {
  try {
    const q = await checkoutService.quote(req.user.uid, req.body.listingIds, req.body.voucherCode);
    res.json({ ...q, voucher: q.voucher ? { code: q.voucher.code, discountAmount: q.voucher.discountAmount } : null, paymentMode: 'demo' });
  } catch (err) { sendError(res, err, 'Failed to calculate the total'); }
}

/** POST /api/checkout/session { listingIds, voucherCode? } — completes a demonstration payment: { checkoutId, completed: true }. */
async function createSession(req, res) {
  try {
    const result = await checkoutService.startCheckout({ buyerId: req.user.uid, listingIds: req.body.listingIds, voucherCode: req.body.voucherCode });
    res.status(201).json(result);
  } catch (err) { sendError(res, err, 'Failed to complete checkout'); }
}

/** GET /api/checkout/validate-voucher/:code?listingId= (kept for the listing page) */
async function validateVoucher(req, res) {
  try {
    const ids = String(req.query.listingIds || req.query.listingId || '').split(',').filter(Boolean);
    const q = await checkoutService.quote(req.user.uid, ids, req.params.code);
    res.json({ valid: true, discountAmount: q.discount, finalPrice: q.total, subtotal: q.subtotal });
  } catch (err) { sendError(res, err, 'Failed to validate voucher'); }
}

async function listOrders(field, req, res) {
  try {
    const snap = await db.collection('orders').where(field, '==', req.user.uid).get();
    const data = snapToArr(snap).sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    res.json({ data });
  } catch (err) {
    console.error('[checkout.listOrders]', err.message);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
}
const getMyOrders = (req, res) => listOrders('buyerId', req, res);
const getMySales  = (req, res) => listOrders('sellerId', req, res);

/** GET /api/checkout/:id — the buyer's own completed checkout (items + total) for the success page. */
async function getSummary(req, res) {
  try {
    res.json(await checkoutService.getCheckoutSummary(req.params.id, req.user.uid));
  } catch (err) { sendError(res, err, 'Failed to load the order'); }
}

module.exports = { getQuote, createSession, validateVoucher, getMyOrders, getMySales, getSummary };
