import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Handshake, TicketPercent, ShieldCheck, MessageSquare, Truck, Star, Megaphone } from 'lucide-react';
import { api } from '../lib/api';
import { CircularLoop } from '../components/illustrations/Illustrations';
import { GlossyTile, ToyCluster } from '../components/illustrations/Glossy';
import { Search, Handshake as HandshakeIcon, PackageCheck } from 'lucide-react';

const STEPS = [
  { title: 'Search or set an alert', desc: 'Browse whole toys and spare parts, or create a Want-to-Buy alert for the exact piece you need.' },
  { title: 'Agree a price', desc: 'Buy at the listed price, or negotiate with the seller through offers and counter-offers.' },
  { title: 'Pay and receive', desc: 'Pay through secure checkout, track the parcel, then confirm delivery and rate the seller.' },
];

const FEATURES = [
  { icon: Bell, title: 'Want-to-Buy alerts', desc: 'Matching listings are found automatically and you are notified straight away.' },
  { icon: Megaphone, title: 'Wanted board', desc: 'Sellers can see live demand and list exactly what collectors are missing.' },
  { icon: Handshake, title: 'Offers and counter-offers', desc: 'Negotiate a fair price before you pay.' },
  { icon: MessageSquare, title: 'Chat with sellers', desc: 'Ask about condition, compatibility or shipping before you buy.' },
  { icon: Truck, title: 'Order tracking', desc: 'Follow each order from payment to delivery with courier tracking numbers.' },
  { icon: Star, title: 'Ratings and reviews', desc: 'Every completed order can be rated, so good sellers stand out.' },
  { icon: TicketPercent, title: 'Vouchers', desc: 'Discount codes are validated securely at checkout.' },
  { icon: ShieldCheck, title: 'Verified sellers', desc: 'Sellers can be verified by the Re:Play team and listings can be reported.' },
];

export default function About() {
  const [impact, setImpact] = useState(null);
  useEffect(() => { api.get('/api/stats/impact').then(r => setImpact(r.platform)).catch(() => {}); }, []);

  return (
    <div>
      <section className="hero-band">
        <div className="container-page pt-12 pb-14 grid gap-10 md:grid-cols-2 items-center">
          <div>
            <p className="section-label">About Re:Play</p>
            <h1 className="hero-band-title">The marketplace for rare toys and the parts that <em>complete</em> them.</h1>
            <p className="hero-band-sub" style={{ marginTop: '1rem', maxWidth: '34rem' }}>
              Re:Play separates whole toys from individual spare parts, so collectors can find the exact piece they are missing
              instead of buying a whole new set, and incomplete toys stay in play instead of going to landfill.
            </p>
            <div className="flex gap-3 mt-7 flex-wrap items-center">
              <Link to="/listings" className="btn-arcade no-underline">Start browsing</Link>
              <Link to="/register" className="btn-pill-light no-underline">Create a free account</Link>
            </div>
          </div>
          <ToyCluster className="w-full max-w-[500px] h-[360px] mx-auto" />
        </div>
      </section>

      <section className="container-page py-14">
        <div className="text-center"><p className="section-label">How it works</p></div>
        <h2 className="section-heading text-center mb-8">From missing part to <em>complete set</em></h2>
        <ol className="grid gap-6 md:grid-cols-3 list-none p-0 m-0">
          {STEPS.map((s, i) => (
            <li key={s.title} className="card p-4">
              <GlossyTile icon={[Search, HandshakeIcon, PackageCheck][i]} tone={['violet', 'pink', 'green'][i]} size={60} />
              <div className="flex items-center gap-2 mt-4 mb-1">
                <span className="inline-flex items-center justify-center w-6 h-6 text-xs font-bold" style={{ background: 'var(--brown)', color: 'var(--milk)', borderRadius: 999 }}>{i + 1}</span>
                <h3 className="text-base font-semibold m-0">{s.title}</h3>
              </div>
              <p className="text-sm m-0" style={{ color: 'var(--brown-mid)' }}>{s.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y" style={{ borderColor: 'var(--line)', background: 'var(--milk)' }}>
        <div className="container-page py-14 grid gap-10 lg:grid-cols-[1fr_1.3fr] items-center">
          <div>
            <p className="section-label">Why it matters</p>
            <h2 className="section-heading">One missing part should not mean a whole toy in the bin</h2>
            <p className="section-sub">
              Many toys are discarded because a single piece is lost or broken. Re:Play connects the people who have spare parts with
              the people who need them, supporting UN Sustainable Development Goal 12: responsible consumption and production.
            </p>
            {impact?.itemsRehomed > 0 && (
              <dl className="grid grid-cols-3 gap-4 mt-6">
                <Fig v={impact.itemsRehomed} l="items given a second life" />
                <Fig v={impact.spareParts} l="spare parts reused" />
                <Fig v={`${impact.plasticKgEstimate} kg`} l="plastic kept in use (est.)" />
              </dl>
            )}
          </div>
          <div className="card p-4 md:p-6"><CircularLoop className="w-full h-auto" /></div>
        </div>
      </section>

      <section className="container-page py-14">
        <h2 className="section-heading mb-8">Everything you need to trade with confidence</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card">
              <GlossyTile icon={Icon} tone={['amber', 'blue', 'pink', 'violet', 'green', 'amber', 'blue', 'brown'][FEATURES.findIndex(f => f.icon === Icon)]} size={44} className="mb-4" />
              <h3 className="text-base font-semibold mb-1">{title}</h3>
              <p className="text-sm m-0" style={{ color: 'var(--brown-mid)' }}>{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Fig({ v, l }) {
  return (
    <div>
      <dd className="m-0 text-2xl font-bold">{typeof v === 'number' ? v.toLocaleString('en-MY') : v}</dd>
      <dt className="text-xs" style={{ color: 'var(--brown-mid)' }}>{l}</dt>
    </div>
  );
}
