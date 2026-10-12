// Friendly messages for Firebase Auth errors on the login and sign-up
// screens. Unknown codes get a generic line — never Firebase's own
// "Firebase: Error (auth/…)" text.
const MESSAGES = {
  'auth/user-not-found': 'Incorrect email or password',
  'auth/wrong-password': 'Incorrect email or password',
  'auth/invalid-credential': 'Incorrect email or password',
  'auth/invalid-email': 'Invalid email address',
  'auth/missing-password': 'Please enter your password',
  'auth/too-many-requests': 'Too many attempts. Please try again later',
  'auth/user-disabled': 'This account has been disabled',
  'auth/email-already-in-use': 'That email is already registered',
  'auth/weak-password': 'Password is too weak',
  'auth/network-request-failed': "Couldn't reach the server. Check your connection and try again.",
};

export function authErrorMessage(error) {
  return MESSAGES[error?.code] ?? 'Something went wrong. Please try again.';
}
