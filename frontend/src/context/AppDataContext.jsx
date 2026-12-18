import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';

const AppDataContext = createContext(null);
const POLL_MS = 15000; // new matches and offer replies show in the header within 15 s (UAT feedback: alerts felt slow at 30 s)
const EMPTY = { cartIds: [], wishlistIds: [], unreadNotifications: 0, unreadMessages: 0 };

/** Header counts + cart/wishlist membership, refreshed every 15 s and after every change. */
export function AppDataProvider({ children }) {
  const { user } = useAuth();
  const [summary, setSummary] = useState(EMPTY);
  const timer = useRef(null);

  const refresh = useCallback(async () => {
    if (!user) { setSummary(EMPTY); return; }
    try { setSummary(await api.get('/api/me/summary')); } catch { /* keep last known values */ }
  }, [user]);

  useEffect(() => {
    refresh();
    clearInterval(timer.current);
    if (user) timer.current = setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, POLL_MS);
    const onFocus = () => refresh();
    window.addEventListener('focus', onFocus);
    return () => { clearInterval(timer.current); window.removeEventListener('focus', onFocus); };
  }, [user, refresh]);

  const toggleWishlist = useCallback(async (listingId) => {
    const saved = summary.wishlistIds.includes(listingId);
    setSummary(s => ({ ...s, wishlistIds: saved ? s.wishlistIds.filter(i => i !== listingId) : [...s.wishlistIds, listingId] }));
    try {
      const r = saved ? await api.delete(`/api/me/wishlist/${listingId}`) : await api.post(`/api/me/wishlist/${listingId}`);
      setSummary(s => ({ ...s, wishlistIds: r.wishlistIds }));
      window.showToast?.(saved ? 'Removed from your wishlist.' : 'Saved to your wishlist.');
    } catch (err) {
      setSummary(s => ({ ...s, wishlistIds: saved ? [...s.wishlistIds, listingId] : s.wishlistIds.filter(i => i !== listingId) }));
      window.showToast?.(err.message || 'Could not update your wishlist.');
    }
  }, [summary.wishlistIds]);

  const addToCart = useCallback(async (listingId) => {
    try {
      const r = await api.post(`/api/me/cart/${listingId}`);
      setSummary(s => ({ ...s, cartIds: r.cartIds }));
      window.showToast?.('Added to your cart.');
      return true;
    } catch (err) { window.showToast?.(err.message || 'Could not add to cart.'); return false; }
  }, []);

  const removeFromCart = useCallback(async (listingId) => {
    try {
      const r = await api.delete(`/api/me/cart/${listingId}`);
      setSummary(s => ({ ...s, cartIds: r.cartIds }));
    } catch (err) { window.showToast?.(err.message || 'Could not update your cart.'); }
  }, []);

  return (
    <AppDataContext.Provider value={{ ...summary, refresh, toggleWishlist, addToCart, removeFromCart }}>
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider');
  return ctx;
}
