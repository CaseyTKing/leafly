import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';

// App-wide auth state. Firebase persists the session to AsyncStorage
// (see static/firebase.js), so on a warm launch `onAuthStateChanged` fires
// with the restored user before the UI needs to route — `initializing`
// covers that first resolve so we don't flash the Welcome screen at a
// user who's already signed in.
//
// The navigator shows the app only while `signedIn` (App.js), so losing the
// session any way — sign-out, revoked token, account deleted elsewhere —
// returns to Welcome. `devGuest` is the dev-only "Developer: Skip" path into
// the app without an account (the shared `anon` data bucket); it can't be
// turned on in release builds.

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => auth.currentUser);
  const [initializing, setInitializing] = useState(true);
  const [devGuest, setDevGuest] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, nextUser => {
      setUser(nextUser);
      if (nextUser) setDevGuest(false);
      setInitializing(false);
    });
    return unsubscribe;
  }, []);

  const enterAsDevGuest = useCallback(() => {
    if (__DEV__) setDevGuest(true);
  }, []);
  const leaveDevGuest = useCallback(() => setDevGuest(false), []);

  const value = useMemo(
    () => ({
      user,
      uid: user?.uid ?? null,
      initializing,
      devGuest,
      signedIn: !!user || devGuest,
      enterAsDevGuest,
      leaveDevGuest,
    }),
    [user, initializing, devGuest, enterAsDevGuest, leaveDevGuest]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}
