// Maps Firebase Auth / Firestore error codes to user-friendly messages.
const MESSAGES = {
  'auth/invalid-credential':     'Incorrect email or password.',
  'auth/wrong-password':         'Incorrect email or password.',
  'auth/user-not-found':         'Incorrect email or password.',
  'auth/invalid-email':          'Please enter a valid email address.',
  'auth/user-disabled':          'This account has been disabled. Please contact support.',
  'auth/too-many-requests':      'Too many attempts. Please wait a few minutes and try again.',
  'auth/email-already-in-use':   'An account with this email already exists. Try logging in instead.',
  'auth/weak-password':          'Password must be at least 8 characters.',
  'auth/network-request-failed': 'Network error. Check your internet connection and try again.',
  'auth/missing-email':          'Please enter your email address.',
  'permission-denied':           'Your account profile could not be loaded. Please try again later.',
};

export function friendlyAuthError(err, fallback = 'Something went wrong. Please try again.') {
  if (MESSAGES[err?.code]) return MESSAGES[err.code];
  // Errors from our own API (e.g. "That username is already taken") are already written for users.
  if (err?.status && err.status < 500 && err.message) return err.message;
  return fallback;
}
