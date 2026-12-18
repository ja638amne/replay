import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { api } from '../lib/api';
import { timeAgo } from '../lib/constants';
import { useAppData } from '../context/AppDataContext';
import { useLiveRefresh, sameOr } from '../lib/useLiveRefresh';
import { NotificationIcon } from '../components/layout/NotificationBell';
import { EmptyState, RowSkeleton, PageHeader } from '../components/ui/Dashboard';

export default function Notifications() {
  const navigate = useNavigate();
  const { refresh } = useAppData();
  const [items, setItems] = useState(null);

  useEffect(() => { api.get('/api/me/notifications').then(r => setItems(r.data || [])).catch(() => setItems([])); }, []);
  useLiveRefresh(() => { api.get('/api/me/notifications').then(r => setItems(sameOr(r.data || []))).catch(() => {}); });

  async function markAll() {
    await api.post('/api/me/notifications/read', {}).catch(() => {});
    setItems(list => list.map(n => ({ ...n, isRead: true })));
    refresh();
  }

  function open(n) {
    if (!n.isRead) api.post('/api/me/notifications/read', { id: n.id }).then(refresh).catch(() => {});
    if (n.link) navigate(n.link);
  }

  return (
    <div className="container-page py-8 md:py-10 max-w-3xl">
      <PageHeader eyebrow="Account" title="Notifications"
        action={items?.some(n => !n.isRead) && <button onClick={markAll} className="btn-outline"><CheckCheck size={16} /> Mark all as read</button>} />
      {items === null ? <RowSkeleton rows={5} /> : items.length === 0
        ? <EmptyState icon={Bell} title="No notifications yet" text="Offers, orders, messages and Want-to-Buy matches will appear here." />
        : (
          <div className="card p-0 overflow-hidden">
            {items.map(n => (
              <button key={n.id} onClick={() => open(n)} className="w-full text-left flex gap-3 px-5 py-4 border-b last:border-b-0 hover:bg-[rgba(61,46,36,0.03)]"
                style={{ borderColor: 'var(--line)', background: n.isRead ? 'transparent' : 'rgba(255,214,107,0.12)' }}>
                <span className="cat-icon w-9 h-9 flex-shrink-0"><NotificationIcon type={n.type} size={17} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{n.title}</span>
                  {n.body && <span className="block text-sm mt-0.5" style={{ color: 'var(--brown-mid)' }}>{n.body}</span>}
                  <span className="block text-xs mt-1" style={{ color: 'var(--brown-lt)' }}>{timeAgo(n.createdAt)}</span>
                </span>
                {!n.isRead && <span className="w-2 h-2 mt-2 flex-shrink-0" style={{ background: 'var(--danger)', borderRadius: 999 }} aria-label="Unread" />}
              </button>
            ))}
          </div>
        )}
    </div>
  );
}
