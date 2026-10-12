// L8: users never see raw "Firebase: Error (auth/...)" text.
import { authErrorMessage } from '../static/authErrors';

it('maps known codes to plain English', () => {
  expect(authErrorMessage({ code: 'auth/network-request-failed' })).toMatch(/connection/i);
  expect(authErrorMessage({ code: 'auth/invalid-credential' })).toBe('Incorrect email or password');
  expect(authErrorMessage({ code: 'auth/email-already-in-use' })).toBe('That email is already registered');
});

it('never shows the raw Firebase message for unknown codes', () => {
  const msg = authErrorMessage({ code: 'auth/internal-error', message: 'Firebase: Error (auth/internal-error).' });
  expect(msg).not.toMatch(/firebase|auth\//i);
  expect(msg).toBe('Something went wrong. Please try again.');
});
