import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Package, TicketPercent, Receipt, ArrowLeft, Search, Flag, History } from 'lucide-react';
import { api } from '../../lib/api';

const NAV = [
  { to: '/admin',          label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users',    label: 'Users',    icon: Users },
  { to: '/admin/listings', label: 'Listings', icon: Package },
  { to: '/admin/reports',  label: 'Reports',  icon: Flag,    badge: 'openReports' },
  { to: '/admin/orders',   label: 'Orders',   icon: Receipt, badge: 'stalledOrders' },
  { to: '/admin/vouchers', label: 'Vouchers', icon: TicketPercent },
  { to: '/admin/search',   label: 'Search analytics', icon: Search },
  { to: '/admin/activity', label: 'Activity log', icon: History },
];

/** Admin shell: navy sidebar with live "needs attention" counters (open reports, orders not shipped in time). */
export default function AdminLayout() {
  const [counts, setCounts] = useState({});
  const { pathname } = useLocation();
  // refresh the counters whenever the admin moves between sections
  useEffect(() => {
    api.get('/api/admin/analytics').then(r => setCounts({ openReports: r.openReports, stalledOrders: r.stalledOrders })).catch(() => {});
  }, [pathname]);

  const Badge = ({ k }) => (k && counts[k] > 0 ? <span className="admin-count" aria-label={`${counts[k]} need attention`}>{counts[k]}</span> : null);

  return (
    <div className="min-h-[calc(100vh-var(--header-h,64px))]">
      <aside className="admin-sidebar hidden lg:flex fixed left-0 bottom-0 flex-col z-40" style={{ width: 232, top: 'var(--header-h, 64px)' }}>
        <p className="px-5 pt-6 pb-3 text-[11px] font-extrabold uppercase tracking-[0.16em] m-0" style={{ color: '#FFD66B' }}>Admin panel</p>
        <nav className="flex-1 px-3 flex flex-col gap-1" aria-label="Admin">
          {NAV.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={17} /> <span className="flex-1">{label}</span> <Badge k={badge} />
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
          <Link to="/listings" className="admin-nav-link"><ArrowLeft size={16} /> View marketplace</Link>
        </div>
      </aside>

      {/* Tabs (mobile / tablet) */}
      <nav className="lg:hidden border-b overflow-x-auto" style={{ borderColor: 'var(--line)', background: 'var(--milk)' }} aria-label="Admin">
        <div className="container-page flex gap-1 py-2">
          {NAV.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end}
              className="btn-ghost btn-sm no-underline whitespace-nowrap"
              style={({ isActive }) => isActive ? { background: 'rgba(47,98,230,0.1)', color: 'var(--cobalt)' } : undefined}>
              <Icon size={15} /> {label} <Badge k={badge} />
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="lg:ml-[232px]">
        <div className="px-4 sm:px-6 lg:px-10 py-8 max-w-[1280px]">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
