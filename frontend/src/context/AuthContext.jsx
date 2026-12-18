import { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import { api } from '../lib/api';

/** The signed-in user's profile from the backend, or null if it does not exist yet (just registered). */
async function fetchProfile() {
  try { return (await api.get('/api/profile/me')).data; }
  catch (err) { if (err.status === 404) return null; throw err; }
}

const AuthContext = createContext(null);

/** Non-sensitive flag ("someone was signed in on this browser"), used only to choose a spinner vs. the landing page on "/". */
export const SESSION_HINT_KEY = 'replay:signedIn';
function setSessionHint(on) {
  try { on ? localStorage.setItem(SESSION_HINT_KEY, '1') : localStorage.removeItem(SESSION_HINT_KEY); } catch { /* storage blocked: harmless */ }
}

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [role,    setRole]    = useState(null);
  const [loading, setLoading] = useState(true);
  // Role chosen on the registration form, used while the new profile is still being created.
  const pendingRole = useRef(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async firebaseUser => {
      setUser(firebaseUser);
      setSessionHint(!!firebaseUser);
      try {
        if (firebaseUser) {
          const [token, profile] = await Promise.all([firebaseUser.getIdTokenResult(), fetchProfile()]);
          setIsAdmin(token.claims?.admin === true);
          setRole(profile?.role || pendingRole.current || 'buyer');
        } else {
          setIsAdmin(false);
          setRole(null);
        }
      } catch (err) {
        // Profile/claims lookup failed (e.g. offline). Fall back to the least-privileged role rather than
        // leaving every protected page on a spinner; the API still enforces roles server-side.
        console.error('Could not load account details:', err);
        setIsAdmin(false);
        setRole(firebaseUser ? 'buyer' : null);
      } finally {
        setLoading(false);
      }
    });
    return unsub;
  }, []);

  async function signUp(email, password, username, displayName, role = 'buyer') {
    pendingRole.current = role;
    const { user: fbUser } = await createUserWithEmailAndPassword(auth, email, password);
    try {
      // The backend validates the details, keeps usernames unique and stores the profile.
      await api.post('/api/profile/me', { username: username.trim(), displayName: displayName.trim(), role });
    } catch (err) {
      // Remove the half-created login so the same email can be used again after fixing the problem.
      await fbUser.delete().catch(() => {});
      pendingRole.current = null;
      throw err;
    }
    setRole(role);
    return fbUser;
  }

  async function signIn(email, password) {
    const { user: fbUser } = await signInWithEmailAndPassword(auth, email, password);
    const [token, profile] = await Promise.all([fbUser.getIdTokenResult(), fetchProfile()]);
    setIsAdmin(token.claims?.admin === true);
    setRole(profile?.role || 'buyer');
    return fbUser;
  }

  async function signOut() {
    await firebaseSignOut(auth);
    setIsAdmin(false);
    setRole(null);
  }

  /** Sends Firebase's password reset email. The link returns the user to our login page. */
  async function resetPassword(email) {
    await sendPasswordResetEmail(auth, email, { url: `${window.location.origin}/login` });
  }

  return (
    <AuthContext.Provider value={{ user, isAdmin, role, loading, signUp, signIn, signOut, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
