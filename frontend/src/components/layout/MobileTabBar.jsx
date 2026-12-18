import { NavLink, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, Plus, MessageSquare, User, Megaphone } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';

/** App-style bottom navigation on phones. Hidden on desktop and in the admin panel. */
export default function MobileTabBar() {
  const { user, role, isAdmin } = useAuth();
  const { unreadMessages } = useAppData();
  const { pathname } = useLocation();
  if (isAdmin || pathname.startsWith('/admin')) return null;

  const isSeller = role === 'seller';
  // sellers: business-first tabs; buyers and guests: shopping tabs
  const tabs = isSeller ? [
    { to: '/home', label: 'Hub', icon: Home, end: true },
    { to: '/dashboard', label: 'Listings', icon: LayoutGrid, end: true },
    { to: '/sell', label: 'Sell', icon: Plus, primary: true },
    { to: '/messages', label: 'Inbox', icon: MessageSquare, count: unreadMessages },
    { to: '/profile', label: 'Me', icon: User },
  ] : [
    { to: user ? '/home' : '/', label: 'Home', icon: Home, end: true }, // guests: the landing page
    { to: '/explore', label: 'Explore', icon: LayoutGrid },
    { to: '/wanted', label: 'Wanted', icon: Megaphone },
    { to: user ? '/messages' : '/login', label: 'Inbox', icon: MessageSquare, count: unreadMessages },
    { to: user ? '/dashboard' : '/login', label: user ? 'Me' : 'Log in', icon: User },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t" aria-label="App"
      style={{ background: 'rgba(255,253,248,0.98)', borderColor: 'var(--line)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <ul className="grid grid-cols-5 list-none m-0 p-0 h-16">
        {tabs.map(({ to, label, icon: Icon, end, primary, count }) => (
          <li key={label} className="flex">
            <NavLink to={to} end={end} className="flex-1 flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium no-underline relative"
              style={({ isActive }) => ({ color: isActive && !primary ? 'var(--brown)' : 'var(--brown-lt)' })}>
              {primary
                ? <span className="w-11 h-11 -mt-5 flex items-center justify-center shadow-piecen-md" style={{ background: 'var(--brown)', color: 'var(--butter)', borderRadius: 999 }}><Icon size={22} /></span>
                : <Icon size={21} />}
              <span>{label}</span>
              {count > 0 && <span className="absolute top-2 left-1/2 ml-2 min-w-[16px] h-4 px-1 text-[10px] font-bold flex items-center justify-center" style={{ background: 'var(--danger)', color: '#fff', borderRadius: 999 }}>{count}</span>}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
