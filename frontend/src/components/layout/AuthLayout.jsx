import { Search, Bell, Handshake, Recycle } from 'lucide-react';
import { ClawCrateMark } from './Logo';

const POINTS = [
  { icon: Search,    text: 'Separate catalogues for whole toys and individual spare parts' },
  { icon: Bell,      text: 'Want-to-Buy alerts emailed when a matching item is listed' },
  { icon: Handshake, text: 'Negotiate prices directly with sellers' },
  { icon: Recycle,   text: 'Keep usable toys and parts in circulation, out of landfill' },
];

/** Two-column auth layout: arcade brand panel (desktop) + form column. */
export default function AuthLayout({ title, subtitle, children, below }) {
  return (
    <div className="container-page py-10 md:py-16">
      <div className="grid lg:grid-cols-2 gap-10 items-center max-w-5xl mx-auto">
        <aside className="auth-panel hidden lg:flex flex-col self-stretch">
          <div className="marquee-bulbs" aria-hidden>{Array.from({ length: 28 }).map((_, i) => <i key={i} style={{ '--k': i < 20 ? i % 10 : (i - 20) % 4 }} />)}</div>
          <div className="auth-panel-inner">
            <div><p className="section-label">Re:Play</p></div>
            <h2 className="auth-panel-title">The marketplace for rare toys and <em>missing parts</em>.</h2>
            <ul className="mt-7 space-y-3.5 list-none p-0">
              {POINTS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3 text-sm" style={{ color: 'rgba(255,255,255,.88)' }}>
                  <span className="auth-point-icon"><Icon size={16} strokeWidth={2.4} /></span>
                  <span className="pt-1.5">{text}</span>
                </li>
              ))}
            </ul>
            <div className="auth-panel-art" aria-hidden><ClawCrateMark height={120} /></div>
          </div>
        </aside>

        <div className="w-full max-w-md mx-auto">
          <h1 className="section-heading m-0">{title}</h1>
          {subtitle && <p className="text-sm mt-2 mb-6" style={{ color: 'var(--brown-mid)' }}>{subtitle}</p>}
          <div className="card">{children}</div>
          {below}
        </div>
      </div>
    </div>
  );
}
