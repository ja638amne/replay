// Shared building blocks for buyer, seller and admin dashboards.
import { GlossyTile } from '../illustrations/Glossy';
import CrateArt from '../illustrations/CrateArt';
import useParallax from '../../lib/useParallax';

const STATUS = {
  active:          { cls: 'badge-success', label: 'Active' },
  sold:            { cls: 'badge-spare',   label: 'Sold' },
  removed:         { cls: 'badge-neutral', label: 'Removed' },
  pending:         { cls: 'badge-warning', label: 'Pending' },
  countered:       { cls: 'badge-spare',   label: 'Countered' },
  buyer_countered: { cls: 'badge-warning', label: 'Buyer countered' },
  accepted:        { cls: 'badge-success', label: 'Accepted' },
  rejected:        { cls: 'badge-danger',  label: 'Rejected' },
  completed:       { cls: 'badge-success', label: 'Completed' },
  paid:            { cls: 'badge-success', label: 'Paid' },
  shipped:         { cls: 'badge-spare',   label: 'Shipped' },
  cancelled:       { cls: 'badge-neutral', label: 'Cancelled' },
  banned:          { cls: 'badge-danger',  label: 'Banned' },
  verified:        { cls: 'badge-success', label: 'Verified' },
  inactive:        { cls: 'badge-neutral', label: 'Inactive' },
};

/** `labels` lets a page reword a status for its audience, e.g. { buyer_countered: 'You countered' }. */
export function StatusBadge({ status, labels = {} }) {
  const s = STATUS[status] || { cls: 'badge-neutral', label: status };
  return <span className={`${s.cls} flex-shrink-0`}>{labels[status] || s.label}</span>;
}

export function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold" style={{ color: 'var(--brown-mid)' }}>{label}</span>
        {Icon && <span className="cat-icon w-9 h-9"><Icon size={17} /></span>}
      </div>
      <div className="stat-value">{value}</div>
      {hint && <div className="text-xs mt-1" style={{ color: 'var(--brown-lt)' }}>{hint}</div>}
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs-pill" role="tablist">
      {tabs.map(t => {
        const active = value === t.key;
        return (
          <button key={t.key} role="tab" aria-selected={active} onClick={() => onChange(t.key)}>
            {t.icon && <t.icon size={16} />}
            {t.label}
            {t.count != null && (
              <span className={t.alert ? 'badge-warning' : 'badge-neutral'}>{t.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** `art` (an illustration element) takes precedence over `icon`. */
export function EmptyState({ icon: Icon, art, title, text, action }) {
  return (
    <div className="empty-state">
      {art ? <div className="mb-4">{art}</div> : Icon && <GlossyTile icon={Icon} tone="blue" size={52} className="mb-4" />}
      <p className="m-0" style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontSize: '1.6rem', lineHeight: 1.1 }}>{title}</p>
      {text && <p className="text-sm mt-1 mb-0 max-w-md mx-auto" style={{ color: 'var(--brown-mid)' }}>{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function RowSkeleton({ rows = 3 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => <div key={i} className="skeleton h-20" />)}
    </div>
  );
}

export function SectionTitle({ icon: Icon, title, action, count }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-3">
      <h2 className="section-title flex items-center gap-2 m-0">
        {Icon && <Icon size={18} style={{ color: 'var(--cobalt)' }} />}
        {title}
        {count != null && <span className="badge-neutral">{count}</span>}
      </h2>
      {action}
    </div>
  );
}

// Each section gets its own crate in the claw, like the crates on the landing page.
const BANNER_CRATES = {
  'explore':          { color: '#FFC83D', lines: ['EXPLORE'] },
  'wanted board':     { color: '#3CC26B', lines: ['WANTED', 'BOARD'] },
  'shops':            { color: '#B07CFF', lines: ['SHOPS'] },
  'collector guides': { color: '#FFC83D', lines: ['GUIDES'] },
  'help centre':      { color: '#F2F4F8', lines: ['HELP'] },
  'trust and safety': { color: '#3CC26B', lines: ['SAFE', 'TRADE'] },
  'legal':            { color: '#F2F4F8', lines: ['THE', 'RULES'] },
  'inbox':            { color: '#FF8A3D', lines: ['INBOX'] },
  'account':          { color: '#E9483B', lines: ['MY', 'STUFF'] },
  'sell':             { color: '#B07CFF', lines: ['SELL', 'A TOY'] },
  'checkout':         { color: '#FF8A3D', lines: ['MY', 'CART'] },
  'buyer dashboard':  { color: '#E9483B', lines: ['MY', 'ORDERS'] },
  'buying':           { color: '#FF8A3D', lines: ['MY', 'BUYS'] },
  'seller hub':       { color: '#3CC26B', lines: ['MY', 'SHOP'] },
  'seller dashboard': { color: '#B07CFF', lines: ['MY', 'SHOP'] },
};

/**
 * Arcade banner used as the header of inner pages: claw-and-crate art that grips and lifts on hover,
 * mouse-follow depth, and running marquee lights. Pass `art={false}` to hide the crate.
 */
export function PageHeader({ eyebrow, title, subtitle, action, art }) {
  const crate = art === false ? null : (art || BANNER_CRATES[String(eyebrow || '').toLowerCase()]);
  const { ref, onMouseMove, onMouseLeave } = useParallax();
  return (
    <div ref={ref} className={`page-banner ${crate ? 'has-art' : ''}`} onMouseMove={crate ? onMouseMove : undefined} onMouseLeave={crate ? onMouseLeave : undefined}>
      <div className="min-w-0 relative z-[1]">
        {eyebrow && <p className="section-label">{eyebrow}</p>}
        <h1 className="page-banner-title">{title}</h1>
        {subtitle && <p className="page-banner-sub">{subtitle}</p>}
      </div>
      {action && <div className="relative z-[1]">{action}</div>}
      {crate && <div className="page-banner-art crate-art parallax" style={{ '--depth': '8px' }}><CrateArt color={crate.color} lines={crate.lines} width={150} /></div>}
    </div>
  );
}
