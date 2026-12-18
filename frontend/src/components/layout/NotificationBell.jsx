import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Handshake, ShoppingBag, Sparkles, MessageSquare, Star, Flag, Info, CheckCheck } from 'lucide-react';
import { api } from '../../lib/api';
import { useAppData } from '../../context/AppDataContext';
import { timeAgo } from '../../lib/constants';

const ICONS = { offer: Handshake, order: ShoppingBag, match: Sparkles, message: MessageSquare, review: Star, report: Flag, system: Info };

export function NotificationIcon({ type, size = 16 }) {
  const Icon = ICONS[type] || Info;
  return <Icon size={size} />;
}

export default function NotificationBell() {
  const { unreadNotifications, refresh } = useAppData();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    api.get('/api/me/notifications').then(r => setItems(r.data || [])).catch(() => setItems([]));
    const onDoc = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  async function openItem(n) {
    setOpen(false);
    if (!n.isRead) { api.post('/api/me/notifications/read', { id: n.id }).then(refresh).catch(() => {}); }
    if (n.link) navigate(n.link);
  }

  async function markAll() {
    await api.post('/api/me/notifications/read', {}).catch(() => {});
    setItems(list => list?.map(n => ({ ...n, isRead: true })));
    refresh();
  }

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(o => !o)} className="btn-ghost px-2.5 relative" aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ''}`} aria-expanded={open} title="Notifications">
        <Bell size={18} />
        {unreadNotifications > 0 && <CountDot n={unreadNotifications} />}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[360px] max-w-[calc(100vw-32px)] shadow-piecen-lg border z-[70] overflow-hidden"
          style={{ background: 'var(--surface)', borderColor: 'var(--line)', borderRadius: 'var(--radius-lg)' }} role="dialog" aria-label="Notifications">
          <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'var(--line)' }}>
            <span className="text-sm font-semibold">Notifications</span>
            <button onClick={markAll} className="text-xs font-semibold inline-flex items-center gap-1" style={{ color: 'var(--brown-mid)' }}><CheckCheck size={14} /> Mark all as read</button>
          </div>
          <div className="max-h-[420px] overflow-y-auto">
            {items === null ? <p className="text-sm p-4 m-0" style={{ color: 'var(--brown-mid)' }}>Loading…</p>
              : items.length === 0 ? <p className="text-sm p-6 text-center m-0" style={{ color: 'var(--brown-mid)' }}>You have no notifications yet.</p>
              : items.slice(0, 12).map(n => (
                <button key={n.id} onClick={() => openItem(n)} className="w-full text-left flex gap-3 px-4 py-3 border-b last:border-b-0 hover:bg-[rgba(61,46,36,0.03)]"
                  style={{ borderColor: 'var(--line)', background: n.isRead ? 'transparent' : 'rgba(255,214,107,0.12)' }}>
                  <span className="cat-icon w-8 h-8 flex-shrink-0"><NotificationIcon type={n.type} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold leading-snug">{n.title}</span>
                    {n.body && <span className="block text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--brown-mid)' }}>{n.body}</span>}
                    <span className="block text-[11px] mt-1" style={{ color: 'var(--brown-lt)' }}>{timeAgo(n.createdAt)}</span>
                  </span>
                  {!n.isRead && <span className="w-2 h-2 mt-1.5 flex-shrink-0" style={{ background: 'var(--danger)', borderRadius: 999 }} aria-label="Unread" />}
                </button>
              ))}
          </div>
          <Link to="/notifications" onClick={() => setOpen(false)} className="block text-center text-sm font-semibold py-2.5 border-t no-underline" style={{ borderColor: 'var(--line)', background: 'var(--milk)' }}>
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}

export function CountDot({ n }) {
  return (
    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 text-[10px] font-bold flex items-center justify-center"
      style={{ background: 'var(--danger)', color: '#fff', borderRadius: 999, border: '2px solid var(--milk)' }}>
      {n > 99 ? '99+' : n}
    </span>
  );
}
