import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { AuthProvider, useAuth, SESSION_HINT_KEY } from './context/AuthContext';
import { AppDataProvider } from './context/AppDataContext';
import Navbar          from './components/layout/Navbar';
import Footer          from './components/layout/Footer';
import MobileTabBar    from './components/layout/MobileTabBar';
import LogoIntro       from './components/layout/LogoIntro';
import { PageSpinner } from './components/ui/Spinner';
import NotFound        from './pages/NotFound';
import Home            from './pages/Home';
import Landing         from './pages/Landing';
import Login           from './pages/Login';
import Register        from './pages/Register';
import ForgotPassword  from './pages/ForgotPassword';
import Dashboard       from './pages/Dashboard';
import Listings        from './pages/Listings';
import ListingDetail   from './pages/ListingDetail';
import UploadListing   from './pages/UploadListing';
import SellerOnly      from './pages/SellerOnly';
import SellerHub       from './pages/SellerHub';
import CheckoutSuccess from './pages/CheckoutSuccess';
import Cart            from './pages/Cart';
import Messages        from './pages/Messages';
import Notifications   from './pages/Notifications';
import Wanted          from './pages/Wanted';
import SellerProfile   from './pages/SellerProfile';
import About           from './pages/About';
import Explore         from './pages/Explore';
import BrandPage       from './pages/BrandPage';
import ToyPage         from './pages/ToyPage';
import Sellers         from './pages/Sellers';
import { GuidesIndex, GuideArticle } from './pages/Guides';
import { Help, Safety, Terms, Privacy } from './pages/InfoPages';
import Profile         from './pages/Profile';
import AdminLayout     from './pages/admin/AdminLayout';
import AdminDashboard  from './pages/admin/AdminDashboard';
import AdminUsers      from './pages/admin/AdminUsers';
import AdminListings   from './pages/admin/AdminListings';
import AdminVouchers   from './pages/admin/AdminVouchers';
import AdminOrders     from './pages/admin/AdminOrders';
import AdminSearch     from './pages/admin/AdminSearch';
import AdminReports    from './pages/admin/AdminReports';
import AdminActivity   from './pages/admin/AdminActivity';

export { PageSpinner };

// Global toast (callable anywhere via window.showToast) + subtle scroll reveal.
function ToastSetup() {
  useEffect(() => {
    let timer;
    window.showToast = (msg) => {
      const el = document.getElementById('rp-toast');
      if (!el) return;
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(timer);
      timer = setTimeout(() => el.classList.remove('show'), 3600);
    };
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add(e.target.classList.contains('reveal') ? 'visible' : 'rv-in');
        observer.unobserve(e.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
    // cards on every page focus in as they scroll into view (same motion as the landing page)
    document.documentElement.classList.add('rv-on');
    const observe = () => document.querySelectorAll('.reveal:not(.visible), .listing-card:not(.rv-in), .product-card:not(.rv-in)').forEach(el => observer.observe(el));
    observe();
    const mo = new MutationObserver(observe);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { mo.disconnect(); observer.disconnect(); };
  }, []);
  return null;
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageSpinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return children;
}

function AdminRoute({ children }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();
  if (loading) return <PageSpinner />;
  if (!user)    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (!isAdmin) return <Navigate to="/home" replace />;
  return children;
}

/**
 * /sell is reached from many places (crate, header, footer, tab bar, Wanted board). One guard decides the
 * outcome so every path behaves the same: guests log in and come back, buyers get an explanation
 * (the API only accepts listings from seller accounts), admins go to their panel.
 */
function SellerRoute({ children }) {
  const { user, loading, role, isAdmin } = useAuth();
  const location = useLocation();
  if (loading) return <PageSpinner />;
  if (!user)    return <Navigate to="/login" replace state={{ from: location.pathname + location.search, intent: 'sell' }} />;
  if (isAdmin)  return <Navigate to="/admin" replace />;
  if (role !== 'seller') return <SellerOnly />;
  return children;
}

/** Re-mounts route content on navigation so every page plays the focus-in transition. */
function PageTransition({ children }) {
  const { pathname } = useLocation();
  const section = pathname.startsWith('/admin') ? '/admin' : pathname; // admin keeps its sidebar steady
  return <div key={section} className="page-enter">{children}</div>;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function SiteFooter() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/admin') || pathname.startsWith('/messages')) return null;
  return <Footer />;
}

const P = (el) => <ProtectedRoute>{el}</ProtectedRoute>;

/** "/" is the public landing page; administrators go to their panel instead. */
/**
 * "/" is the public landing page for visitors who are not signed in.
 * Signed-in users go straight to the marketplace (/home), admins to their panel.
 * While Firebase is still restoring the session, a returning signed-in user (hint saved by AuthContext)
 * sees a short spinner instead of a flash of the landing page; new visitors see the landing page immediately.
 */
function LandingGate() {
  const { user, loading, isAdmin } = useAuth();
  if (loading) return hadSessionHint() ? <PageSpinner /> : <Landing />;
  if (isAdmin) return <Navigate to="/admin" replace />;
  if (user)    return <Navigate to="/home" replace />;
  return <Landing />;
}

/**
 * /home is the signed-in home: buyers get the shopping Home, sellers get the Seller Hub (business view).
 * Visitors who are not signed in get the landing page instead.
 */
function HomeGate() {
  const { user, loading, role, isAdmin } = useAuth();
  if (loading) return hadSessionHint() ? <PageSpinner /> : <Navigate to="/" replace />;
  if (!user) return <Navigate to="/" replace />;
  if (isAdmin) return <Navigate to="/admin" replace />;
  return role === 'seller' ? <SellerHub /> : <Home />;
}

function hadSessionHint() {
  try { return localStorage.getItem(SESSION_HINT_KEY) === '1'; } catch { return false; }
}

export default function App() {
  return (
    <AuthProvider>
      <AppDataProvider>
        <BrowserRouter>
          <ScrollToTop />
          <div id="rp-toast" role="status" aria-live="polite" />
          <ToastSetup />
          <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-1 pb-16 md:pb-0" style={{ paddingTop: 'var(--header-h, 64px)' }}>
              <PageTransition>
              <Routes>
                <Route path="/"                  element={<LandingGate />} />
                <Route path="/home"              element={<HomeGate />} />
                <Route path="/login"             element={<Login />} />
                <Route path="/register"          element={<Register />} />
                <Route path="/forgot-password"   element={<ForgotPassword />} />
                <Route path="/listings"          element={<Listings />} />
                <Route path="/listings/:id"      element={<ListingDetail />} />
                <Route path="/wanted"            element={<Wanted />} />
                <Route path="/about"             element={<About />} />
                <Route path="/explore"           element={<Explore />} />
                <Route path="/brands/:brand"     element={<BrandPage />} />
                <Route path="/toys/:brand/:toy"  element={<ToyPage />} />
                <Route path="/sellers"           element={<Sellers />} />
                <Route path="/guides"            element={<GuidesIndex />} />
                <Route path="/guides/:slug"      element={<GuideArticle />} />
                <Route path="/help"              element={<Help />} />
                <Route path="/safety"            element={<Safety />} />
                <Route path="/terms"             element={<Terms />} />
                <Route path="/privacy"           element={<Privacy />} />
                <Route path="/sellers/:username" element={<SellerProfile />} />
                <Route path="/dashboard"         element={P(<Dashboard />)} />
                <Route path="/sell"              element={<SellerRoute><UploadListing /></SellerRoute>} />
                <Route path="/profile"           element={P(<Profile />)} />
                <Route path="/cart"              element={P(<Cart />)} />
                <Route path="/messages"          element={P(<Messages />)} />
                <Route path="/messages/:id"      element={P(<Messages />)} />
                <Route path="/notifications"     element={P(<Notifications />)} />
                <Route path="/checkout/success"  element={P(<CheckoutSuccess />)} />
                <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
                  <Route index           element={<AdminDashboard />} />
                  <Route path="users"    element={<AdminUsers />} />
                  <Route path="listings" element={<AdminListings />} />
                  <Route path="reports"  element={<AdminReports />} />
                  <Route path="vouchers" element={<AdminVouchers />} />
                  <Route path="orders"   element={<AdminOrders />} />
                  <Route path="search"   element={<AdminSearch />} />
                  <Route path="activity" element={<AdminActivity />} />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
              </PageTransition>
            </main>
            <SiteFooter />
            <MobileTabBar />
            <LogoIntro />
          </div>
        </BrowserRouter>
      </AppDataProvider>
    </AuthProvider>
  );
}
