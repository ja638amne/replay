// Voucher validation used by checkout quotes. Usage is recorded at fulfilment (checkoutService.fulfilCheckout).
const { db } = require('../lib/firebase');
const { round2 } = require('../lib/util');

/**
 * Validates a voucher for a given subtotal and user. Pure read.
 * Returns { id, code, discountAmount, finalPrice } or { error }.
 */
async function validateAndApplyVoucher(code, subtotal, userId) {
  const normalized = String(code || '').toUpperCase().trim();
  if (!normalized) return { error: 'Please enter a voucher code' };

  const snap = await db.collection('vouchers').where('code', '==', normalized).limit(1).get();
  if (snap.empty) return { error: 'This voucher code is not valid' };

  const voucher = { id: snap.docs[0].id, ...snap.docs[0].data() };
  if (!voucher.isActive) return { error: 'This voucher is no longer active' };
  if (voucher.expiresAt && voucher.expiresAt.toDate() < new Date()) return { error: 'This voucher has expired' };
  if (voucher.maxUses != null && (voucher.currentUses || 0) >= voucher.maxUses) return { error: 'This voucher has reached its usage limit' };
  if (subtotal < Number(voucher.minPurchase || 0)) return { error: `A minimum purchase of RM ${Number(voucher.minPurchase).toFixed(2)} is required for this voucher` };

  const used = await db.collection('voucher_usages').doc(`${voucher.id}_${userId}`).get();
  if (used.exists) return { error: 'You have already used this voucher' };

  const discountAmount = voucher.discountType === 'percent'
    ? round2(subtotal * Number(voucher.discountValue) / 100)
    : Math.min(Number(voucher.discountValue), subtotal);

  const finalPrice = Math.max(0, round2(subtotal - discountAmount));
  return { id: voucher.id, code: voucher.code, discountAmount: round2(subtotal - finalPrice), finalPrice };
}

module.exports = { validateAndApplyVoucher };
