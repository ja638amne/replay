import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogIn, ShoppingBag, Store, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/layout/AuthLayout';
import PasswordInput from '../components/ui/PasswordInput';
import Alert from '../components/ui/Alert';
import { friendlyAuthError } from '../lib/authErrors';
import { playLogoIntro } from '../components/layout/LogoIntro';

// Demo accounts are only shown in local development (or when explicitly enabled),
// never on the public deployment.
const SHOW_TEST_ACCOUNTS = import.meta.env.DEV || import.meta.env.VITE_SHOW_TEST_ACCOUNTS === 'true';
const TEST_ACCOUNTS = [
  { role: 'Buyer',  icon: ShoppingBag, email: 'buyer@replay.test' },
  { role: 'Seller', icon: Store,       email: 'seller@replay.test' },
  { role: 'Admin',  icon: Shield,      email: 'admin@replay.test' },
];

export default function Login() {
  const { signIn } = useAuth();
  const navigate   = useNavigate();
  const location   = useLocation();
  const [form, setForm]       = useState({ email: '', password: '' });
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.email.trim() || !form.password) { setError('Please enter your email and password.'); return; }
    setError(''); setLoading(true);
    try {
      await signIn(form.email.trim(), form.password);
      playLogoIntro();
      navigate(location.state?.from || '/home', { replace: true });
    } catch (err) {
      setError(friendlyAuthError(err, 'Login failed. Please check your details and try again.'));
    } finally { setLoading(false); }
  }

  return (
    <AuthLayout
      title="Log in to Re:Play"
      subtitle="Welcome back. Enter your details to continue."
      below={<>
        <p className="text-center text-sm mt-5" style={{ color: 'var(--brown-mid)' }}>
          New to Re:Play? <Link to="/register" state={location.state} className="font-semibold underline" style={{ color: 'var(--brown)' }}>Create an account</Link>
        </p>
        {SHOW_TEST_ACCOUNTS && (
          <div className="mt-6 border" style={{ borderColor: 'var(--line)', borderStyle: 'dashed', borderRadius: 'var(--radius-lg)' }}>
            <p className="text-xs font-semibold uppercase tracking-wider px-4 pt-3 pb-2 m-0" style={{ color: 'var(--brown-mid)' }}>
              Test accounts (development only)
            </p>
            {TEST_ACCOUNTS.map(({ role, icon: Icon, email }) => (
              <button key={role} type="button" onClick={() => setForm({ email, password: '' })}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left border-t hover:bg-[rgba(61,46,36,0.04)]"
                style={{ borderColor: 'var(--line)' }}>
                <Icon size={16} style={{ color: 'var(--brown-mid)' }} />
                <span className="text-sm font-medium w-14">{role}</span>
                <span className="text-xs font-mono truncate" style={{ color: 'var(--brown-mid)' }}>{email}</span>
                <span className="text-xs ml-auto" style={{ color: 'var(--brown-lt)' }}>Fill</span>
              </button>
            ))}
          </div>
        )}
      </>}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Alert type="error">{error}</Alert>
        <div>
          <label htmlFor="login-email" className="label">Email</label>
          <input id="login-email" type="email" required autoComplete="email" className="input"
            placeholder="you@example.com" value={form.email}
            onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="login-password" className="label">Password</label>
            <Link to="/forgot-password" className="text-xs font-semibold underline" style={{ color: 'var(--brown-mid)' }}>Forgot password?</Link>
          </div>
          <PasswordInput id="login-password" value={form.password}
            onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
        </div>
        <button type="submit" disabled={loading} className="btn-primary btn-lg w-full">
          <LogIn size={17} /> {loading ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthLayout>
  );
}
