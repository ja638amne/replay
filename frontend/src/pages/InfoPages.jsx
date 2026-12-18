import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ShieldCheck, MessageSquare, CreditCard, PackageCheck, Flag, Eye } from 'lucide-react';
import { PageHeader } from '../components/ui/Dashboard';

function Page({ eyebrow, title, intro, children }) {
  return (
    <div className="container-page py-8 md:py-10">
      <PageHeader eyebrow={eyebrow} title={title} subtitle={intro} />
      <div className="max-w-3xl">{children}</div>
    </div>
  );
}

const FAQ = [
  ['What is the difference between a whole toy and a spare part?', 'A whole toy is a complete item or set. A spare part is a single piece, such as an arm, wheel, head or accessory, sold so you can complete or repair a toy you already own.'],
  ['How do Want-to-Buy alerts work?', 'Create an alert describing what you need (brand, toy, part, budget). Whenever a seller lists a matching item, you get an in-app notification and an email with a link to it. Your request also appears anonymously on the Wanted board so sellers know there is demand.'],
  ['Can I negotiate the price?', 'Yes, on listings marked Negotiable. Send an offer below the listed price; the seller can accept, reject or counter. When a price is agreed, it is applied automatically at checkout.'],
  ['How do I pay?', 'Add items to your cart (or press Buy now) and complete the checkout. Items are reserved for you for 30 minutes while you pay, so nobody else can buy them in the meantime. This version of Re:Play uses demo payments, so no real money is charged.'],
  ['How is my order delivered?', 'After payment, the seller ships the item and adds the courier and tracking number. You can follow the status in your dashboard and confirm when it arrives.'],
  ['How do ratings work?', 'Once you confirm that an order has arrived, you can rate the seller from 1 to 5 stars and leave a comment. Ratings are shown on the seller’s listings and shop page.'],
  ['How do I become a seller?', 'Choose “Seller” when you create your account. Sellers can create listings with up to three photos, respond to offers and manage shipments from the seller dashboard.'],
  ['How do I report a problem with a listing?', 'Open the listing and choose “Report this listing”. Reports are confidential and reviewed by the Re:Play team.'],
];

export function Help() {
  const [open, setOpen] = useState(0);
  return (
    <Page eyebrow="Help centre" title="Frequently asked questions" intro="Answers to the most common questions about buying and selling on Re:Play.">
      <div className="card p-0 overflow-hidden">
        {FAQ.map(([q, a], i) => (
          <div key={q} className="border-b last:border-b-0" style={{ borderColor: 'var(--line)' }}>
            <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-semibold">
              {q} <ChevronDown size={18} className="flex-shrink-0 transition-transform" style={{ transform: open === i ? 'rotate(180deg)' : 'none' }} />
            </button>
            {open === i && <p className="px-5 pb-4 m-0 text-sm" style={{ color: 'var(--brown-mid)' }}>{a}</p>}
          </div>
        ))}
      </div>
      <p className="text-sm mt-6" style={{ color: 'var(--brown-mid)' }}>Still need help? Read our <Link to="/safety" className="underline font-semibold">safety tips</Link>.</p>
    </Page>
  );
}

const TIPS = [
  { icon: CreditCard, title: 'Always pay on Re:Play', text: 'Never transfer money directly to a seller. Payments made outside Re:Play are not protected or tracked.' },
  { icon: Eye, title: 'Check photos and descriptions', text: 'Look closely at the photos, condition and compatibility details. Use chat to ask for more photos if anything is unclear.' },
  { icon: ShieldCheck, title: 'Prefer verified, well-rated sellers', text: 'The verified badge and star rating show who has a reliable history on Re:Play.' },
  { icon: MessageSquare, title: 'Keep conversations in Re:Play chat', text: 'Do not share passwords, banking details or one-time codes with anyone.' },
  { icon: PackageCheck, title: 'Confirm delivery only when it arrives', text: 'Only tap “I received it” once the item is in your hands and matches the listing.' },
  { icon: Flag, title: 'Report anything suspicious', text: 'Use “Report this listing” for counterfeits, scams or unsafe items. Reports are confidential.' },
];

export function Safety() {
  return (
    <Page eyebrow="Trust and safety" title="Buying and selling safely" intro="Simple habits that keep every trade on Re:Play safe.">
      <div className="grid gap-4 sm:grid-cols-2">
        {TIPS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="card">
            <span className="cat-icon mb-3"><Icon size={18} /></span>
            <h2 className="text-base font-semibold mb-1">{title}</h2>
            <p className="text-sm m-0" style={{ color: 'var(--brown-mid)' }}>{text}</p>
          </div>
        ))}
      </div>
    </Page>
  );
}

export function Terms() {
  return (
    <Page eyebrow="Legal" title="Terms of use" intro="By using Re:Play you agree to these terms.">
      <div className="card space-y-4 text-sm" style={{ color: 'var(--brown-mid)' }}>
        <Section t="1. Accounts">You are responsible for keeping your login details secure and for all activity on your account. You must provide accurate information when registering.</Section>
        <Section t="2. Listings">Sellers must describe items honestly, including condition and any missing or damaged parts, and must own the items they list. Counterfeit, unsafe or prohibited items are not allowed.</Section>
        <Section t="3. Payments and orders">Payments are completed through Re:Play checkout (demo payments in this version: no real money is charged). Sellers must ship paid orders promptly and provide a valid tracking number. Buyers must confirm delivery only after receiving the item.</Section>
        <Section t="4. Conduct">Harassment, fraud and attempts to move payments off the platform are not permitted. Re:Play may remove listings or suspend accounts that break these terms.</Section>
        <Section t="5. Reviews">Reviews must reflect a genuine purchase experience. Re:Play may remove reviews that are abusive or misleading.</Section>
      </div>
    </Page>
  );
}

export function Privacy() {
  return (
    <Page eyebrow="Legal" title="Privacy policy" intro="How Re:Play collects and uses your information.">
      <div className="card space-y-4 text-sm" style={{ color: 'var(--brown-mid)' }}>
        <Section t="What we collect">Account details (name, username, email), listings, offers, orders, messages and Want-to-Buy alerts you create, plus basic search activity used to improve search results.</Section>
        <Section t="How we use it">To operate the marketplace: matching alerts with listings, processing orders, sending notifications and emails, and preventing fraud. Search activity is analysed in aggregate only.</Section>
        <Section t="Who can see it">Your display name, rating and listings are public. Your email address, alerts and messages are private. Wanted-board requests are shown without names.</Section>
        <Section t="Payments">Re:Play never asks for or stores card details. This version uses demo payments, so no card is needed and no money is charged.</Section>
        <Section t="Your choices">You can edit your profile at any time and remove alerts or listings from your dashboard.</Section>
      </div>
    </Page>
  );
}

function Section({ t, children }) {
  return <div><h2 className="text-base font-semibold mb-1" style={{ color: 'var(--brown)' }}>{t}</h2><p className="m-0">{children}</p></div>;
}
