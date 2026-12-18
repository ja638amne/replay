import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ChevronLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/layout/AuthLayout';
import Alert from '../components/ui/Alert';
import { friendlyAuthError } from '../lib/authErrors';

export default function ForgotPassword() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Please enter a valid email address.');
    setLoading(true); setError('');
    try {
      await resetPassword(email.trim());
      setSent(true);
    } catch (err) {
      // Do not reveal whether an account exists for this email.
      if (err?.code === 'auth/user-not-found') setSent(true);
      else setError(friendlyAuthError(err, 'We could not send the reset email. Please try again.'));
    } finally { setLoading(false); }
  }

  return (
    <AuthLayout title="Reset your password" subtitle="Enter the email you used to register and we will send you a reset link."
      below={<p className="text-center text-sm mt-5"><Link to="/login" className="inline-flex items-center gap-1 font-semibold underline" style={{ color: 'var(--brown)' }}><ChevronLeft size={15} /> Back to log in</Link></p>}>
      {sent ? (
        <Alert type="success">
          If an account exists for <strong>{email.trim()}</strong>, a password reset link is on its way. Check your inbox and spam folder. The link expires in one hour.
        </Alert>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <Alert type="error">{error}</Alert>
          <div>
            <label htmlFor="fp-email" className="label">Email</label>
            <input id="fp-email" type="email" autoComplete="email" className="input" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <button type="submit" disabled={loading} className="btn-primary btn-lg w-full"><Mail size={17} /> {loading ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}
    </AuthLayout>
  );
}
