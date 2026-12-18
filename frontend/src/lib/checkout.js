import { api } from './api';

/**
 * Completes checkout for the given listings with a demonstration payment (no real money is charged),
 * then opens the success page. Throws with a user-friendly message on failure.
 */
export async function startCheckout(listingIds, voucherCode, navigate) {
  const res = await api.post('/api/checkout/session', { listingIds, ...(voucherCode ? { voucherCode } : {}) });
  if (res.completed) navigate(`/checkout/success?checkout=${encodeURIComponent(res.checkoutId)}`);
}
