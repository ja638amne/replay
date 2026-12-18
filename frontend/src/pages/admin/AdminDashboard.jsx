import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Package, CircleCheck, Tag, Receipt, CreditCard, Wallet, Flag, Truck, UserPlus, PackagePlus, Bell, Ban, CheckCircle2 } from 'lucide-react';
import { api } from '../../lib/api';
import { formatRM } from '../../lib/constants';
import { StatCard, PageHeader } from '../../components/ui/Dashboard';
import { ChartCard, ColumnChart, BarList, SimpleTable } from '../../components/admin/Charts';
import ImpactCard from '../../components/ui/ImpactCard';
import Alert from '../../components/ui/Alert';

const STATS = [
  { key: 'totalUsers',     label: 'Registered users', icon: Users },
  { key: 'totalListings',  label: 'Total listings',   icon: Package },
  { key: 'activeListings', label: 'Active listings',  icon: CircleCheck },
  { key: 'soldListings',   label: 'Sold listings',    icon: Tag },
  { key: 'totalOrders',    label: 'Total orders',     icon: Receipt },
  { key: 'paidOrders',     label: 'Successful orders', icon: CreditCard },
];

export default function AdminDashboard() {
  const [stats, setStats]     = useState(null);
  const [impact, setImpact]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  useEffect(() => {
    api.get('/api/admin/analytics')
      .then(r => setStats(r))
      .catch(err => setError(err.message || 'Analytics could not be loaded.'))
      .finally(() => setLoading(false));
    api.get('/api/stats/impact').then(r => setImpact(r.platform)).catch(() => {});
  }, []);

  const attention = stats ? [
    { n: stats.openReports,   label: 'Open reports',  text: 'Listings reported by users', to: '/admin/reports', icon: Flag },
    { n: stats.stalledOrders, label: 'Late shipments', text: `Paid over ${stats.stalledAfterDays} days, not shipped`, to: '/admin/orders?filter=stalled', icon: Truck },
    { n: stats.ordersToShip,  label: 'Awaiting shipment', text: 'Paid orders sellers still need to ship', to: '/admin/orders?filter=paid', icon: Receipt, warnOnly: true },
    { n: stats.bannedUsers,   label: 'Banned accounts', text: 'Suspended users', to: '/admin/users?filter=banned', icon: Ban, info: true },
  ] : [];

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Platform overview" subtitle="Live figures from the Re:Play database." art={false} />
      {error && <Alert type="error" className="mb-6">{error}</Alert>}

      {loading ? (
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-24" />)}</div>
      ) : stats && (
        <>
          {/* needs attention */}
          <h2 className="section-title mb-3">Needs attention</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-7">
            {attention.map(a => {
              const tone = a.info ? 'is-ok' : a.n === 0 ? 'is-ok' : a.warnOnly ? 'is-warn' : 'is-bad';
              const Icon = a.n === 0 && !a.info ? CheckCircle2 : a.icon;
              return (
                <Link key={a.label} to={a.to} className={`attn ${tone} no-underline`}>
                  <span className="attn-icon"><Icon size={20} /></span>
                  <span className="min-w-0">
                    <span className="attn-num">{a.n}</span>
                    <span className="block text-sm font-semibold" style={{ color: 'var(--brown)' }}>{a.label}</span>
                    <span className="block text-xs truncate" style={{ color: 'var(--brown-mid)' }}>{a.text}</span>
                  </span>
                </Link>
              );
            })}
          </div>

          {/* this week */}
          <h2 className="section-title mb-3">Last 7 days</h2>
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-7">
            <StatCard icon={UserPlus}    label="New users"     value={stats.newUsers7d} />
            <StatCard icon={PackagePlus} label="New listings"  value={stats.newListings7d} />
            <StatCard icon={Wallet}      label="Revenue"       value={formatRM(stats.revenue7d)} />
            <StatCard icon={Bell}        label="Active Want-to-Buy alerts" value={stats.activeAlerts} hint="Buyer demand right now" />
          </div>

          <h2 className="section-title mb-3">All time</h2>
          <div className="grid gap-4 md:grid-cols-2 mb-4">
            <div className="admin-revenue">
              <div>
                <p className="text-sm m-0" style={{ color: 'rgba(255,255,255,.8)' }}>Total revenue (successful orders)</p>
                <p className="m-0 mt-1" style={{ fontFamily: "'Anton', sans-serif", fontSize: 38, letterSpacing: '.02em', color: '#FFD66B' }}>{formatRM(stats.totalRevenue)}</p>
              </div>
              <span className="flex items-center justify-center w-12 h-12" style={{ background: 'linear-gradient(180deg,#FFE58A,#FFC93C)', color: '#3A2208', borderRadius: 14, boxShadow: '0 3px 0 #C4860A' }}><Wallet size={22} /></span>
            </div>
            {impact && <ImpactCard impact={impact} label="Platform circular impact" />}
          </div>

          <div className="grid gap-4 grid-cols-2 lg:grid-cols-3 mb-6">
            {STATS.map(s => <StatCard key={s.key} icon={s.icon} label={s.label} value={(stats[s.key] ?? 0).toLocaleString('en-MY')} />)}
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <ChartCard title="Monthly sales" subtitle="Revenue from successful orders, last 6 months"
              table={<SimpleTable rows={stats.monthlySales || []} columns={[
                { key: 'label', label: 'Month' }, { key: 'orders', label: 'Orders' }, { key: 'revenue', label: 'Revenue', render: r => formatRM(r.revenue) },
              ]} />}>
              <ColumnChart data={stats.monthlySales || []} labelKey="label" valueKey="revenue" money secondary={d => `${d.orders} order${d.orders !== 1 ? 's' : ''}`} />
            </ChartCard>

            <ChartCard title="Top brands" subtitle="Units sold by brand"
              table={<SimpleTable rows={stats.topBrands || []} columns={[
                { key: 'brand', label: 'Brand' }, { key: 'units', label: 'Units' }, { key: 'revenue', label: 'Revenue', render: r => formatRM(r.revenue) },
              ]} />}>
              <BarList data={stats.topBrands || []} labelKey="brand" valueKey="units" format={v => `${v} sold`} secondary={d => formatRM(d.revenue)} />
            </ChartCard>
          </div>
        </>
      )}
    </div>
  );
}
