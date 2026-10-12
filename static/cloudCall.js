import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';

// Calls one of the Leafly Cloud Functions (functions/index.js). Errors come
// back with `code` set to the callable code without the "functions/" prefix
// (e.g. 'unauthenticated', 'resource-exhausted') and, for errors the server
// meant for the user, a readable `message`.
export async function callFunction(name, data, { timeout = 15000 } = {}) {
  try {
    const result = await httpsCallable(functions, name, { timeout })(data);
    return result.data;
  } catch (err) {
    const code = String(err?.code ?? '').replace(/^functions\//, '') || 'internal';
    const wrapped = new Error(err?.message ?? 'Request failed');
    wrapped.code = code;
    throw wrapped;
  }
}

// Messages for the codes users can actually hit.
export function cloudErrorMessage(err, fallback) {
  switch (err?.code) {
    case 'resource-exhausted':
    case 'invalid-argument':
      return err.message;
    case 'unauthenticated':
      return 'Sign in to use this.';
    case 'unavailable':
    case 'deadline-exceeded':
      return "Couldn't reach Leafly's servers. Check your connection and try again.";
    default:
      return fallback;
  }
}
