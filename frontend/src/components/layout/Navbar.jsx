import { Link, NavLink as RouterNavLink, useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import {
  Search, Plus, LayoutDashboard, User, LogOut, Shield, ShoppingCart, MessageSquare, Heart, Store, ChevronDown,
  Home, Compass, LayoutGrid, Tags, Megaphone, BookOpen, Info, Bell, Package, Truck, Handshake, ShoppingBag,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { BRANDS } from '../../lib/constants';
import Logo from './Logo';
import NotificationBell, { CountDot } from './NotificationBell';

/** Every main page, named, so users can see where everything lives. */
const PAGES = [
  { label: 'Home',    to: '/home',     icon: Home,       match: p => p === '/home' || p === '/' }, // guests: "/" (see below)
  { label: 'Explore', to: '/explore',  icon: Compass,    match: p => p === '/explore' || p.startsWith('/toys') },
  { label: 'Browse',  to: '/listings', icon: LayoutGrid, match: p => p.startsWith('/listings') },
  { label: 'Brands',  icon: Tags,      menu: true,       match: p => p.startsWith('/brands') },
  { label: 'Wanted',  to: '/wanted',   icon: Megaphone,  match: p => p === '/wanted' },
  { label: 'Shops',   to: '/sellers',  icon: Store,      match: p => p.startsWith('/sellers') },
  { label: 'Guides',  to: '/guides',   icon: BookOpen,   match: p => p.startsWith('/guides') },
  { label: 'About',   to: '/about',    icon: Info,       match: p => p === '/about' },
];

/** Seller accounts get a business-first page bar (shopping lives under "Marketplace"). */
const tabOf = (s) => new URLSearchParams(s).get('tab') || '';
const buyingView = (s) => new URLSearchParams(s).get('view') === 'buying';
const SELLER_PAGES = [
  { label: 'Seller hub',   to: '/home',                icon: Home,       match: p => p === '/home' || p === '/' },
  { label: 'My listings',  to: '/dashboard',           icon: Package,    match: (p, s) => p === '/dashboard' && !buyingView(s) && ['', 'listings'].includes(tabOf(s)) },
  { label: 'Orders',       to: '/dashboard?tab=sales', icon: Truck,      match: (p, s) => p === '/dashboard' && !buyingView(s) && tabOf(s) === 'sales' },
  { label: 'Offers',       to: '/dashboard?tab=offers',icon: Handshake,  match: (p, s) => p === '/dashboard' && !buyingView(s) && tabOf(s) === 'offers' },
  { label: 'Buyer demand', to: '/wanted',              icon: Megaphone,  match: p => p === '/wanted' },
  { label: 'Marketplace',  to: '/listings',            icon: ShoppingBag, match: p => ['/listings', '/explore', '/brands', '/toys', '/sellers'].some(x => p.startsWith(x)) },
  { label: 'Guides',       to: '/guides',              icon: BookOpen,   match: p => p.startsWith('/guides') },
];

/** Keeps --header-h in sync with the real header height (page bar shows on desktop only). */
function useHeaderHeight(ref) {
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const set = () => document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set); ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
}

export default function Navbar() {
  const { user, isAdmin, role, signOut } = useAuth();
  const { cartIds, unreadMessages, wishlistIds } = useAppData();
  const navigate = useNavigate();
  const location = useLocation();
  const headerRef = useRef(null);
  const [scrolled, setScrolled] = useState(false);
  const [search, setSearch] = useState('');
  useHeaderHeight(headerRef);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const q = new URLSearchParams(location.search).get('search');
    setSearch(location.pathname === '/listings' && q ? q : '');
  }, [location.pathname, location.search]);

  function submitSearch(e) {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/listings?search=${encodeURIComponent(q)}` : '/listings');
  }

  async function handleSignOut() {
    await signOut();
    navigate('/');
    window.showToast?.('You have been logged out.');
  }

  const isSeller = role === 'seller' && !isAdmin;
  const showPageBar = !isAdmin && !location.pathname.startsWith('/admin');

  return (
    <header ref={headerRef} className="fixed top-0 inset-x-0 z-50 transition-shadow duration-200"
      style={{ background: 'rgba(255,253,248,0.97)', backdropFilter: 'saturate(180%) blur(12px)', WebkitBackdropFilter: 'saturate(180%) blur(12px)', borderBottom: '1px solid var(--line)', boxShadow: scrolled ? '0 2px 12px rgba(61,46,36,0.06)' : 'none' }}>
      <nav className="container-page flex items-center h-16 gap-3 md:gap-5" aria-label="Main">
        <Logo to={isAdmin ? '/admin' : user ? '/home' : '/'} />

        {!isAdmin && (
          <form onSubmit={submitSearch} role="search" className="flex flex-1 min-w-0 max-w-2xl relative">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--brown-lt)' }} />
            <input type="search" size={1} aria-label="Search Re:Play" className="input pl-10 sm:pr-24 py-2.5 w-full min-w-0" style={{ background: 'var(--cream)', borderColor: 'transparent' }}
              placeholder="Search toys, spare parts, brands" value={search} onChange={e => setSearch(e.target.value)} />
            <button type="submit" className="btn-primary btn-sm absolute right-1.5 top-1/2 -translate-y-1/2 hidden sm:inline-flex">Search</button>
          </form>
        )}

        <div className={`flex items-center gap-0.5 flex-shrink-0 ${isAdmin ? 'ml-auto' : ''}`}>
          {!user && <>
            <Link to="/login" className="btn-ghost no-underline hidden sm:inline-flex">Log in</Link>
            <Link to="/register" className="btn-primary no-underline">Sign up</Link>
          </>}

          {user && <>
            {isSeller && <Link to="/sell" className="btn-butter no-underline mr-2 hidden md:inline-flex"><Plus size={16} /> Sell</Link>}
            {!isAdmin && <LabelledIcon to={buyerTab('saved', isSeller)} icon={Heart} label="Saved" dot={wishlistIds.length > 0} hideMobile />}
            {!isAdmin && <LabelledIcon to="/messages" icon={MessageSquare} label="Inbox" count={unreadMessages} hideMobile />}
            <div className="flex flex-col items-center"><NotificationBell /><span className="hidden lg:block text-[10px] font-medium -mt-1" style={{ color: 'var(--brown-mid)' }}>Alerts</span></div>
            {!isAdmin && <LabelledIcon to="/cart" icon={ShoppingCart} label="Cart" count={cartIds.length} />}
            <AccountMenu isAdmin={isAdmin} isSeller={isSeller} onSignOut={handleSignOut} />
          </>}
        </div>
      </nav>

      {showPageBar && (
        <div className="hidden md:block border-t" style={{ borderColor: 'var(--line)' }}>
          <div className="container-page flex items-center gap-1 h-11 text-sm">
            {(isSeller ? SELLER_PAGES : PAGES).map(p => {
              const active = p.match(location.pathname, location.search);
              const style = { color: active ? 'var(--brown)' : 'var(--brown-mid)', boxShadow: active ? 'inset 0 -2px 0 var(--brown)' : 'none' };
              const inner = <><p.icon size={15} /> {p.label}</>;
              return p.menu
                ? <BrandMenu key={p.label} style={style}>{inner}</BrandMenu>
                : <Link key={p.label} to={p.label === 'Home' && !user ? '/' : p.to} aria-current={active ? 'page' : undefined}
                    className="no-underline h-full px-3 inline-flex items-center gap-1.5 whitespace-nowrap font-medium transition-colors hover:text-[color:var(--brown)]" style={style}>
                    {inner}
                  </Link>;
            })}
          </div>
        </div>
      )}
    </header>
  );
}

/** Buyer-side dashboard tab. Sellers keep their buying tools under the dashboard's "Buying" view. */
function buyerTab(tab, isSeller) {
  return isSeller ? `/dashboard?view=buying&tab=${tab}` : `/dashboard?tab=${tab}`;
}

function BrandMenu({ children, style }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname, location.search]);
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  return (
    <div className="relative h-full" ref={ref}>
      <button onClick={() => setOpen(o => !o)} aria-expanded={open} className="h-full px-3 font-medium inline-flex items-center gap-1.5 whitespace-nowrap" style={style}>
        {children} <ChevronDown size={14} />
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1 w-52 py-1 border shadow-piecen-lg z-[60]" style={{ background: 'var(--surface)', borderColor: 'var(--line)', borderRadius: 'var(--radius-md)' }}>
          {BRANDS.map(b => (
            <Link key={b} to={`/brands/${encodeURIComponent(b)}`} className="block px-3 py-2 text-sm no-underline hover:bg-[rgba(61,46,36,0.04)]">{b}</Link>
          ))}
          <Link to="/explore" className="block px-3 py-2 text-sm font-semibold no-underline border-t mt-1" style={{ borderColor: 'var(--line)' }}>All brands and collections</Link>
        </div>
      )}
    </div>
  );
}

function AccountMenu({ isAdmin, isSeller, onSignOut }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname, location.search]);
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  const name = user?.displayName || user?.email?.split('@')[0] || 'Account';
  const initials = name.split(/[\s._]+/).map(s => s[0]).join('').slice(0, 2).toUpperCase();
  const items = isAdmin
    ? [['Admin panel', '/admin', Shield], ['Profile settings', '/profile', User]]
    : [
        ...(isSeller
          ? [['Seller dashboard', '/dashboard', LayoutDashboard], ['Create listing', '/sell', Plus], ['Orders to ship', '/dashboard?tab=sales', Store],
             ['My purchases', buyerTab('orders', true), ShoppingCart]]
          : [['Dashboard', '/dashboard', LayoutDashboard], ['My orders', '/dashboard?tab=orders', Store]]),
        ['Saved items', buyerTab('saved', isSeller), Heart],
        ['Want-to-Buy alerts', buyerTab('alerts', isSeller), Bell],
        ['Messages', '/messages', MessageSquare],
        ['Profile settings', '/profile', User],
      ];

  return (
    <div className="relative ml-1 flex flex-col items-center" ref={ref}>
      <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label="Account menu"
        className="w-9 h-9 flex items-center justify-center text-xs font-bold" style={{ borderRadius: 999, background: 'var(--brown)', color: 'var(--butter)' }}>
        {initials}
      </button>
      <span className="hidden lg:block text-[10px] font-medium" style={{ color: 'var(--brown-mid)' }}>Me</span>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-60 border shadow-piecen-lg z-[70] overflow-hidden" style={{ background: 'var(--surface)', borderColor: 'var(--line)', borderRadius: 'var(--radius-lg)' }} role="menu">
          <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--line)' }}>
            <p className="text-sm font-semibold m-0 truncate">{name}</p>
            <p className="text-xs m-0 truncate" style={{ color: 'var(--brown-mid)' }}>{user?.email}</p>
          </div>
          <div className="py-1">
            {items.map(([label, to, Icon]) => (
              <Link key={to} to={to} role="menuitem" className="flex items-center gap-3 px-4 py-2 text-sm no-underline hover:bg-[rgba(61,46,36,0.04)]">
                <Icon size={16} style={{ color: 'var(--brown-mid)' }} /> {label}
              </Link>
            ))}
          </div>
          <button onClick={onSignOut} role="menuitem" className="w-full flex items-center gap-3 px-4 py-2.5 text-sm border-t" style={{ borderColor: 'var(--line)', color: 'var(--danger)' }}>
            <LogOut size={16} /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

/** Icon button with a small text label underneath on large screens. */
function LabelledIcon({ to, icon: Icon, label, count, dot, hideMobile }) {
  return (
    <RouterNavLink to={to} title={label} aria-label={count ? `${label}, ${count}` : label}
      className={`no-underline flex-col items-center px-2 py-1 relative ${hideMobile ? 'hidden md:flex' : 'flex'}`}
      style={({ isActive }) => ({ color: isActive ? 'var(--brown)' : 'var(--brown-mid)', borderRadius: 'var(--radius-md)' })}>
      <span className="relative inline-flex p-1"><Icon size={19} />
        {count > 0 && <CountDot n={count} />}
        {!count && dot && <span className="absolute top-0.5 right-0.5 w-2 h-2" style={{ background: '#C0392B', borderRadius: 999 }} />}
      </span>
      <span className="hidden lg:block text-[10px] font-medium leading-none">{label}</span>
    </RouterNavLink>
  );
}
