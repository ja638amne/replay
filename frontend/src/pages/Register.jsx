import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingBag, Store, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/layout/AuthLayout';
import PasswordInput from '../components/ui/PasswordInput';
import Alert from '../components/ui/Alert';
import { friendlyAuthError } from '../lib/authErrors';
import { playLogoIntro } from '../components/layout/LogoIntro';

const ROLES = [
  { value: 'buyer',  label: 'Buyer',  icon: ShoppingBag, desc: 'Find and buy toys and spare parts' },
  { value: 'seller', label: 'Seller', icon: Store,       desc: 'List toys and parts for sale' },
];

const FIELDS = [
  { key: 'displayName', label: 'Full name', type: 'text',  placeholder: 'e.g. Alex Tan',       autoComplete: 'name' },
  { key: 'username',    label: 'Username',  type: 'text',  placeholder: 'e.g. alextan_toys',   autoComplete: 'username', hint: '3 to 30 characters: letters, numbers and underscores.' },
  { key: 'email',       label: 'Email',     type: 'email', placeholder: 'you@example.com',    autoComplete: 'email' },
];

export default function Register() {
  const { signUp } = useAuth();
  const navigate   = useNavigate();
  const location   = useLocation();
  // Where the visitor was heading before they had to sign up (passed on from a protected page or the login page).
  const from   = location.state?.from;
  const wantsToSell = location.state?.intent === 'sell' || from?.startsWith('/sell');
  const [form, setForm]   = useState({ email: '', password: '', username: '', displayName: '' });
  const [role, setRole]   = useState(wantsToSell ? 'seller' : 'buyer');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function validate() {
    if (!form.displayName.trim()) return 'Please enter your full name.';
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(form.username)) return 'Username must be 3 to 30 characters using letters, numbers or underscores.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return 'Please enter a valid email address.';
    if (form.password.length < 8) return 'Password must be at least 8 characters.';
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const err = validate(); if (err) { setError(err); return; }
    setError(''); setLoading(true);
    try {
      await signUp(form.email.trim(), form.password, form.username, form.displayName, role);
      playLogoIntro();
      // Return to where they were going; a buyer who was heading to /sell lands on Home instead of the seller-only page.
      const back = from && !(from.startsWith('/sell') && role !== 'seller') ? from : null;
      navigate(back || (role === 'seller' ? '/sell' : '/home'), { replace: true });
    } catch (err) {
      setError(friendlyAuthError(err, 'Registration failed. Please try again.'));
    } finally { setLoading(false); }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join Re:Play to buy, sell and complete your collection."
      below={
        <p className="text-center text-sm mt-5" style={{ color: 'var(--brown-mid)' }}>
          Already have an account? <Link to="/login" state={location.state} className="font-semibold underline" style={{ color: 'var(--brown)' }}>Log in</Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Alert type="error">{error}</Alert>

        <fieldset>
          <legend className="label">I want to join as a</legend>
          <div className="grid grid-cols-2 gap-2">
            {ROLES.map(({ value, label, icon: Icon, desc }) => {
              const active = role === value;
              return (
                <button key={value} type="button" onClick={() => setRole(value)} aria-pressed={active}
                  className="flex flex-col items-start gap-1 p-3 text-left transition-colors"
                  style={{
                    borderRadius: 'var(--radius-md)',
                    border: `1px solid ${active ? 'var(--brown)' : 'var(--line)'}`,
                    background: active ? 'rgba(61,46,36,0.05)' : 'var(--surface)',
                    boxShadow: active ? 'inset 0 0 0 1px var(--brown)' : 'none',
                  }}>
                  <Icon size={18} style={{ color: active ? 'var(--brown)' : 'var(--brown-mid)' }} />
                  <span className="text-sm font-semibold">{label}</span>
                  <span className="text-xs leading-snug" style={{ color: 'var(--brown-mid)' }}>{desc}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {FIELDS.map(f => (
          <div key={f.key}>
            <label htmlFor={`reg-${f.key}`} className="label">{f.label}</label>
            <input id={`reg-${f.key}`} type={f.type} required autoComplete={f.autoComplete} className="input"
              placeholder={f.placeholder} value={form[f.key]}
              onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} />
            {f.hint && <p className="text-xs mt-1 mb-0" style={{ color: 'var(--brown-mid)' }}>{f.hint}</p>}
          </div>
        ))}

        <div>
          <label htmlFor="reg-password" className="label">Password</label>
          <PasswordInput id="reg-password" autoComplete="new-password" placeholder="At least 8 characters"
            value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} />
        </div>

        <button type="submit" disabled={loading} className="btn-primary btn-lg w-full">
          <UserPlus size={17} /> {loading ? 'Creating account…' : `Create ${role} account`}
        </button>
      </form>
    </AuthLayout>
  );
}
