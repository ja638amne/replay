import { useEffect, useRef } from 'react';
import { useAppData } from '../context/AppDataContext';

/**
 * Keeps a dashboard up to date without a manual page refresh. Calls `load` (not on mount: the page's
 * own effect does the first load):
 *  - every `intervalMs` while the tab is visible,
 *  - when the user comes back to the tab or window,
 *  - as soon as the header counters show a new notification or message (a match, offer reply or order update).
 */
export function useLiveRefresh(load, intervalMs = 15000) {
  const { unreadNotifications, unreadMessages } = useAppData();
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    const run = () => { if (document.visibilityState === 'visible') loadRef.current(); };
    const t = setInterval(run, intervalMs);
    window.addEventListener('focus', run);
    document.addEventListener('visibilitychange', run);
    return () => { clearInterval(t); window.removeEventListener('focus', run); document.removeEventListener('visibilitychange', run); };
  }, [intervalMs]);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    loadRef.current();
  }, [unreadNotifications, unreadMessages]);
}

/** setState helper: keeps the old value when nothing changed, so a refresh does not re-render or re-fetch needlessly. */
export const sameOr = (next) => (prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next);
