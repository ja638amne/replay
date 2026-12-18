import { Link } from 'react-router-dom';
import { Store, LayoutGrid, Bell, LifeBuoy } from 'lucide-react';
import { GlossyTile } from '../components/illustrations/Glossy';

/**
 * Shown on /sell to signed-in buyers. Listings can only be created by seller accounts (enforced by the API),
 * so instead of a form that would fail on submit, explain why and offer the next useful steps.
 */
export default function SellerOnly() {
  const actions = [
    { to: '/listings', icon: LayoutGrid, title: 'Browse listings', text: 'Find whole toys and spare parts.' },
    { to: '/dashboard?tab=alerts', icon: Bell, title: 'Set a Want-to-Buy alert', text: 'Get told when the part you need is listed.' },
    { to: '/help', icon: LifeBuoy, title: 'Help centre', text: 'How buyer and seller accounts work.' },
  ];
  return (
    <div className="container-page py-12 md:py-16">
      <div className="max-w-xl mx-auto text-center">
        <GlossyTile icon={Store} tone="amber" size={64} className="mb-5" />
        <h1 className="section-heading m-0">Selling needs a seller account</h1>
        <p className="section-sub mx-auto mt-3">
          You are signed in with a buyer account, which can buy, make offers and set alerts. Creating listings needs a
          seller account (seller accounts can also buy). To start selling, sign up with a seller account.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3 max-w-3xl mx-auto mt-8">
        {actions.map(({ to, icon: Icon, title, text }) => (
          <Link key={to} to={to} className="product-card no-underline p-4 flex flex-col gap-2">
            <span className="cat-icon w-9 h-9"><Icon size={17} /></span>
            <span className="font-semibold">{title}</span>
            <span className="text-sm" style={{ color: 'var(--brown-mid)' }}>{text}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
